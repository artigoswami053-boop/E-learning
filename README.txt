WEBSITE CLONE - KAISE CHALAYEIN (How to run)
=============================================

1) Is ZIP ko unzip (Extract All) karein.

2) Chalane ke 3 aasaan tareeke - koi bhi ek:

   a) Windows:  START-WINDOWS.bat par double-click.
   b) Mac/Linux: terminal me  sh start-mac-linux.sh
   c) VS Code:  folder kholein -> Terminal -> "npm start"
                (ya Ctrl+Shift+B -> "Start website clone")

   Browser apne aap khulega:  http://localhost:8080/...
   Band karne ke liye terminal me Ctrl+C.

   Zaroorat: Node.js (https://nodejs.org) YA Python 3. "npm install" ki zaroorat NAHI.

3) Do versions milte hain:
   - Live version (default page): original HTML + saari JS, isliye text
     animations, scroll animations, GSAP, three.js / WebGL 3D sab chalte hain.
   - Frozen snapshot:  http://localhost:8080/__snapshot
     Jaisa page capture ke time dikh raha tha. CSS animations (@keyframes)
     chalti hain, 3D canvas ek image ban jata hai. JS nahi chalti.

IMPORTANT
 - index.html ko seedha double-click (file://) karke ya VS Code "Live
   Server" se mat kholein. Isi wajah se pehle errors aate the (CORS,
   "module script" MIME error, 3D model load nahi hona, fonts missing).
   Hamesha upar wale tareeke se server chalayein.
 - VS Code ki "Problems" tab me minified code ki red lines dikh sakti hain -
   wo asli errors nahi hain, site phir bhi theek chalegi.
 - Jo file capture nahi hui, server use original website se live le aata hai
   aur site/_live me save kar deta hai (agli baar offline bhi chalegi).
   Bilkul offline chalana ho:  node server.js --offline

FOLDER
 site/                 saari website files (original folder structure me)
 site/_external/       doosri websites (CDN, fonts, 3D models) ki files
 site/__snapshot.html  frozen snapshot
 _meta/site.json       URL -> file ka map (server isse padhta hai)
 server.js / server.py chhota local server

LIMITS (imaandari se)
 - Login, payment, search, database jaise server-side features copy nahi
   ho sakte; wo original server par hi chalte hain.
 - Kuch sites (Cloudflare protection, signed/expiring URLs, API keys jo sirf
   unke domain par chalti hain) 100% offline replica nahi deti.
 - Site ka design/code copyright us site ke owner ka hai - sirf seekhne /
   personal use ke liye use karein.
