@echo off
setlocal
cd /d "%~dp0"

set "OUTPUT_DIR=%TEMP%\financias-frontend-java-backend"
if not exist "%OUTPUT_DIR%" mkdir "%OUTPUT_DIR%"

javac -encoding UTF-8 -sourcepath backend\src\main\java -d "%OUTPUT_DIR%" backend\src\main\java\com\controlefinanceiro\ApiServer.java
if errorlevel 1 (
    echo Nao foi possivel compilar o servico Java.
    pause
    exit /b 1
)

powershell -NoProfile -Command "try { $null = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:8080/api/summary' -TimeoutSec 2; exit 0 } catch { exit 1 }" >nul 2>nul
if errorlevel 1 (
    start "" /min java -cp "%OUTPUT_DIR%" com.controlefinanceiro.ApiServer
    powershell -NoProfile -Command "$deadline = (Get-Date).AddSeconds(30); do { try { $null = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:8080/api/summary' -TimeoutSec 2; exit 0 } catch { Start-Sleep -Milliseconds 500 } } while ((Get-Date) -lt $deadline); exit 1"
    if errorlevel 1 (
        echo O servico Java nao iniciou na porta 8080.
        pause
        exit /b 1
    )
)

npm run dev -- --open
