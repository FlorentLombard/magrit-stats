@echo off
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel% equ 0 (py -3 serve.py & goto fin)
where python >nul 2>nul
if %errorlevel% equ 0 (python serve.py & goto fin)
where node >nul 2>nul
if %errorlevel% equ 0 (node serve.mjs & goto fin)
echo Installez Python 3 ou Node.js, puis relancez ce fichier.
echo Autre possibilite : hebergez ce dossier sur un serveur web statique.
:fin
pause
