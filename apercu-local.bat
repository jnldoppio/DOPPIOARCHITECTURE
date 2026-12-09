@echo off
REM Lance le site complet en local (la version en ligne reste en maintenance)
cd /d "%~dp0"
start "" http://localhost:4000/
bundle exec jekyll serve --config _config.yml,_config.dev.yml
pause
