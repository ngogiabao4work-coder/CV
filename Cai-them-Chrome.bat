@echo off
rem Cai playwright-core de app mo duoc Chrome that tren may. Khong tai them trinh duyet nao.
rem Tep nay chi dung chu khong dau, ly do ghi trong Chay-Radar.bat.
setlocal
title Radar Thuc Tap - cai them phan Chrome
chcp 65001 >nul
pushd "%~dp0"
if not exist "server.js" goto chua_giai_nen

set "PATH=%PATH%;%ProgramFiles%\nodejs;%LOCALAPPDATA%\Programs\nodejs"
where /q npm
if errorlevel 1 goto thieu_node

type "src\win\dang-cai-chrome.txt"
call npm install --include=optional --ignore-scripts --no-package-lock --no-audit --no-fund >nul
rem Goi tuy chon cai hong thi npm van bao xong, nen thu nap goi moi biet da cai duoc chua.
call node -e "require('playwright-core')" >nul 2>nul
if errorlevel 1 goto khong_cai_duoc
echo.
type "src\win\xong-chrome.txt"
goto cho

:khong_cai_duoc
echo.
type "src\win\khong-cai-duoc.txt"
goto cho

:thieu_node
type "src\win\thieu-node.txt"
pause >nul
start "" "https://nodejs.org/en/download"
goto xong

:chua_giai_nen
echo.
echo   App chua duoc giai nen.
echo   Bam chuot phai vao tep .zip, chon Extract All (Giai nen tat ca),
echo   roi mo thu muc vua giai nen va bam dup Cai-them-Chrome.bat trong do.
echo.
echo   Bam phim bat ky de dong.

:cho
pause >nul

:xong
popd
endlocal
