@echo off
setlocal
if defined IMAGE_SPATTER_PYTHON goto configured
where.exe py.exe >nul 2>&1
if not errorlevel 1 goto launcher
where.exe python.exe >nul 2>&1
if not errorlevel 1 goto python
echo Install Python 3.10 or newer and reopen the terminal. 1>&2
exit /b 1

:configured
"%IMAGE_SPATTER_PYTHON%" "%~dp0run.py" %*
exit /b %errorlevel%

:launcher
py.exe -3 "%~dp0run.py" %*
exit /b %errorlevel%

:python
python.exe "%~dp0run.py" %*
exit /b %errorlevel%
