@echo off
where git
echo ---
dir "C:\Program Files\Git\bin\git.exe" 2>nul || echo "Pas la"
dir "C:\Program Files (x86)\Git\bin\git.exe" 2>nul || echo "Pas la (x86)"
pause
