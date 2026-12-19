'use strict';
// Создаёт хеш пароля для ADMIN_PASSWORD_HASH. Пароль вводится в терминале и нигде не сохраняется.
const readline = require('readline');
const { hashPassword } = require('../lib/auth');
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
rl.stdoutMuted = true;
rl._writeToOutput = function (s) { if (!rl.stdoutMuted || s.includes('Пароль')) rl.output.write(s); };
rl.question('Пароль для админки (минимум 12 символов): ', (pw) => {
  rl.output.write('\n');
  rl.close();
  if (!pw || pw.length < 12) { console.error('Слишком короткий пароль.'); process.exit(1); }
  console.log('\nДобавьте в .env на сервере:\nADMIN_PASSWORD_HASH=' + hashPassword(pw));
});
