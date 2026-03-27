Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd c:/Users/ASUS/satvicweb/consumer; npm run dev -- --port 5173"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd c:/Users/ASUS/satvicweb/admin; npm run dev -- --port 5174"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd c:/Users/ASUS/satvicweb/partner; npm run dev -- --port 5175"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd c:/Users/ASUS/satvicweb/driver; npm run dev -- --port 5176"
