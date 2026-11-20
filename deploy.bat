@echo off
cd /d "C:\Users\alexa\OneDrive\Bureau\spearmeet-final"
echo === Git commit ===
"C:\Program Files\Git\cmd\git.exe" add src/pages/ProfilChasseur.jsx src/pages/Reglages.jsx
"C:\Program Files\Git\cmd\git.exe" commit -m "fix: early returns pour Notifications et Reglages dans ProfilChasseur"
echo === Vercel deploy ===
npx vercel --prod
echo === Termine ===
pause
