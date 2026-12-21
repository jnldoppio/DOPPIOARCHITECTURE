@echo off
REM Apercu de la PAGE DE MAINTENANCE (ce que voient les visiteurs en ligne)
REM Adresse : http://localhost:4001 (le site complet reste sur apercu-local.bat, port 4000)
cd /d "%~dp0"
call bundle exec jekyll serve --config _config.yml --port 4001 --destination _site_maintenance --open-url
pause
