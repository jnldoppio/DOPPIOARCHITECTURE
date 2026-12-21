@echo off
REM Lance le site complet en local (la version en ligne reste en maintenance)
REM Le navigateur s ouvre tout seul quand le serveur est pret (option --open-url)
cd /d "%~dp0"
call bundle exec jekyll serve --config _config.yml,_config.dev.yml --open-url
pause
