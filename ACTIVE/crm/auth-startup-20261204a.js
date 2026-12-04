(() => {
  const form = document.getElementById('loginForm');
  const button = form.querySelector('button[type="submit"]');
  const error = document.getElementById('authError');
  let ready = false;
  // A failed app load must never fall back to a native GET with credentials.
  form.addEventListener('submit', event => {
    if (!ready) event.preventDefault();
  });
  const fail = message => {
    if (ready) return;
    error.textContent = message;
    button.disabled = true;
    button.textContent = 'CRM не загрузилась';
  };
  document.addEventListener('crm:auth-ready', () => {
    ready = true;
    button.disabled = false;
    button.textContent = 'Войти в CRM';
  }, {once: true});
  window.addEventListener('error', event => {
    const resource = event.target;
    if (resource?.tagName === 'SCRIPT') {
      fail('Не удалось загрузить файл CRM. Обновите страницу без кэша.');
    } else {
      fail('Ошибка запуска CRM. Обновите страницу; если ошибка повторится, сообщите администратору.');
    }
  }, true);
  window.addEventListener('unhandledrejection', () => {
    fail('Ошибка запуска CRM. Обновите страницу; если ошибка повторится, сообщите администратору.');
  });
  setTimeout(() => fail('Загрузка CRM задерживается. Проверьте соединение и обновите страницу без кэша.'), 15000);
})();
