@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo  ENVOI DU SITE DOPPIO SUR GITHUB
echo  ------------------------------
for /f "tokens=*" %%a in ('findstr /b "maintenance:" _config.yml') do echo  Etat du site en ligne apres envoi : %%a
echo.
git status -s
echo.
set "MSG="
set /p "MSG= Description des modifications (Entree = Mise a jour du site) : "
if "%MSG%"=="" set "MSG=Mise a jour du site"
git add -A
git commit -m "%MSG%"
git push
echo.
if errorlevel 1 (echo  /!\ L'envoi a echoue : envoie une capture a Claude.) else (echo  Termine. En ligne d'ici 1 a 2 minutes.)
echo.
pause
