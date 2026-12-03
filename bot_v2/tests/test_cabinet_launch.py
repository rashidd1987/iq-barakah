"""The reply keyboard must lead to a signed inline launch, never an unsigned WebApp."""
import ast
from pathlib import Path
from types import SimpleNamespace
from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock

ROOT=Path(__file__).parents[2]
def function(path,name):
 node=next(n for n in ast.parse((ROOT/path).read_text()).body if isinstance(n,(ast.FunctionDef,ast.AsyncFunctionDef)) and n.name==name)
 node.decorator_list=[]
 node.body=[n for n in node.body if not isinstance(n,(ast.Import,ast.ImportFrom))]
 return compile(ast.fix_missing_locations(ast.Module(body=[node],type_ignores=[])),str(path),'exec')
def obj(**kw):return SimpleNamespace(**kw)
class CabinetLaunchTest(IsolatedAsyncioTestCase):
 async def test_reply_button_does_not_launch_unsigned_app(self):
  c=dict(ReplyKeyboardMarkup=obj,KeyboardButton=obj,normalize_lang=lambda x:x,t=lambda lang,key:key)
  exec(function('bot_v2/keyboards/inline.py','kb_bottom_menu'),c)
  kb=c['kb_bottom_menu']('https://example.com/app')
  button=next(b for row in kb.keyboard for b in row if b.text=='bottom.miniapp')
  self.assertFalse(hasattr(button,'web_app'))
 async def test_cabinet_returns_signed_capable_inline_button_without_changing_progress(self):
  c=dict(Message=object,AsyncSession=object,Config=object,InlineKeyboardButton=obj,InlineKeyboardMarkup=obj,WebAppInfo=obj,
         _message_lang=AsyncMock(return_value='ru'),_miniapp_url_with_params=lambda url,lang:url+'?lang='+lang,t=lambda l,k:k)
  exec(function('bot_v2/handlers/start.py','msg_cabinet'),c)
  message=obj(answer=AsyncMock());session=object()
  await c['msg_cabinet'](message,session,obj(miniapp_url='https://example.com/app'))
  message.answer.assert_awaited_once()
  markup=message.answer.await_args.kwargs['reply_markup']
  self.assertEqual(markup.inline_keyboard[0][0].web_app.url,'https://example.com/app?lang=ru')

 async def test_launch_url_has_release_cache_key(self):
  from urllib.parse import urlencode,parse_qs,urlparse
  c=dict(normalize_lang=lambda x:x,urlencode=urlencode)
  exec(function('bot_v2/keyboards/inline.py','_miniapp_url_with_params'),c)
  url=c['_miniapp_url_with_params']('https://example.com/miniapp.html?v=old','ru')
  self.assertEqual(parse_qs(urlparse(url).query)['release'],['20261203c'])
  self.assertEqual(parse_qs(urlparse(url).query)['v'],['old'])
