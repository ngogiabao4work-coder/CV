@echo off
rem Tep nay chi dung chu khong dau: cmd doc sai tep .bat co dau tieng Viet.
rem Cau bao co dau nam trong src\win, hien bang lenh type sau khi doi bang ma.
setlocal
title Radar Thuc Tap
chcp 65001 >nul
pushd "%~dp0"
if not exist "server.js" goto chua_giai_nen

rem Vua cai Node xong thi cua so nay co the chua biet Node nam o dau.
set "PATH=%PATH%;%ProgramFiles%\nodejs;%LOCALAPPDATA%\Programs\nodejs"
where /q node
if errorlevel 1 goto thieu_node
call node -e "require('node:sqlite')" >nul 2>nul
if errorlevel 1 goto node_cu

call node --disable-warning=ExperimentalWarning server.js
if "%errorlevel%"=="0" goto xong
echo.
type "src\win\loi-chay.txt"
pause >nul
goto xong

:thieu_node
type "src\win\thieu-node.txt"
goto mo_trang_node

:node_cu
type "src\win\node-cu.txt"

:mo_trang_node
pause >nul
start "" "https://nodejs.org/en/download"
goto xong

:chua_giai_nen
echo.
echo   App chua duoc giai nen.
echo   Bam chuot phai vao tep .zip, chon Extract All (Giai nen tat ca),
echo   roi mo thu muc vua giai nen va bam dup Chay-Radar.bat trong do.
echo.
echo   Bam phim bat ky de dong.
pause >nul

:xong
popd
endlocal
