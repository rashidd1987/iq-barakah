"""Exercise cabinet entry points without a live bot or any participant writes."""
import ast
from pathlib import Path
from types import SimpleNamespace
from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock, Mock
from urllib.parse import parse_qs, urlencode, urlparse, urlsplit

ROOT = Path(__file__).parents[1]
URL = "https://example.com/miniapp.html?v=old"


def load(scope, path, *names):
    """Keep these checks runnable in the dependency-free Python CI job."""
    tree = ast.parse((ROOT / path).read_text())
    for name in names:
        node = next(n for n in tree.body if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef))
                    and n.name == name)
        node.decorator_list = []
        node.body = [n for n in node.body if not isinstance(n, (ast.Import, ast.ImportFrom))]
        exec(compile(ast.Module(body=[node], type_ignores=[]), str(path), "exec"), scope)


class Menu(SimpleNamespace):
    pass


class CabinetLaunchTest(IsolatedAsyncioTestCase):
    def setUp(self):
        obj = SimpleNamespace
        self.bot = obj(get_chat_menu_button=AsyncMock(return_value=None),
                       set_chat_menu_button=AsyncMock())
        self.msg = obj(answer=AsyncMock(), text="/cabinet", chat=obj(type="private", id=123),
                       from_user=obj(id=123), bot=self.bot)
        self.config = obj(miniapp_url=URL)
        self.ctx = dict(
            Message=object, AsyncSession=object, Config=object, FSMContext=object,
            ReplyKeyboardMarkup=obj, KeyboardButton=obj, InlineKeyboardMarkup=obj,
            InlineKeyboardButton=obj, MenuButtonWebApp=Menu, WebAppInfo=obj,
            normalize_lang=lambda x: x, urlencode=urlencode, urlsplit=urlsplit,
            _message_lang=AsyncMock(return_value="ru"), _log=Mock(), TelegramAPIError=RuntimeError,
            t=lambda lang, key: "📱 Личный кабинет" if key == "bottom.miniapp" else key,
            _CABINET_TEXTS={"📱 Личный кабинет"},
        )
        load(self.ctx, "keyboards/inline.py", "kb_bottom_menu", "_miniapp_url_with_params")
        load(self.ctx, "handlers/start.py", "_install_cabinet_menu", "msg_cabinet", "cmd_start")

    async def test_repair_replaces_cached_keyboard_and_installs_signed_chat_menu(self):
        await self.ctx["msg_cabinet"](self.msg, object(), self.config)
        refresh, launch = self.msg.answer.await_args_list
        keyboard = refresh.kwargs["reply_markup"].keyboard
        button = next(b for row in keyboard for b in row if b.text == "📱 Личный кабинет")
        self.assertFalse(hasattr(button, "web_app"))
        inline = launch.kwargs["reply_markup"].inline_keyboard[0][0]
        installed = self.bot.set_chat_menu_button.await_args.kwargs
        self.assertEqual(installed["chat_id"], 123)
        self.assertEqual(installed["menu_button"].web_app.url, inline.web_app.url)
        self.assertEqual(parse_qs(urlparse(inline.web_app.url).query),
                         {"v": ["old"], "lang": ["ru"], "release": ["20261226a"]})

    async def test_reply_tap_sends_only_launch_even_if_menu_api_is_down(self):
        self.msg.text = "📱 Личный кабинет"
        self.bot.get_chat_menu_button.side_effect = TimeoutError
        await self.ctx["msg_cabinet"](self.msg, object(), self.config)
        self.msg.answer.assert_awaited_once()
        self.assertTrue(self.msg.answer.await_args.kwargs["reply_markup"].inline_keyboard[0][0].web_app)

    async def test_existing_menu_is_preserved(self):
        for url in ["https://other.example/app", self.ctx["_miniapp_url_with_params"](URL, "ru")]:
            self.bot.get_chat_menu_button.return_value = Menu(
                text="Личный кабинет", web_app=SimpleNamespace(url=url))
            await self.ctx["msg_cabinet"](self.msg, object(), self.config)
        self.bot.set_chat_menu_button.assert_not_awaited()

    async def test_recovery_link_keeps_fsm_and_does_not_register_user(self):
        self.msg.text = "/start cabinet"
        state = AsyncMock()
        await self.ctx["cmd_start"](self.msg, object(), self.config, state)
        state.clear.assert_not_awaited()
        self.assertEqual(self.msg.answer.await_count, 2)
        self.msg.chat.type = "group"
        await self.ctx["cmd_start"](self.msg, object(), self.config, state)
        self.assertEqual(self.msg.answer.await_count, 2)
        state.clear.assert_not_awaited()
