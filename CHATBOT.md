# AI chat – Ploty Náplava

Webový chat je pouze frontend v `index.html`, `styles.css` a `script.js`. Odpovědi i konverzace zajišťuje Webilio přes veřejný endpoint:

`https://dashboard.webilio.cz/api/public/ai-chat/message?site_key=plotynaplava`

Do frontendového kódu se nevkládá žádný API klíč ani lokální systémový prompt. Frontend posílá historii zpráv a identifikátor konverzace; Webilio vrací odpověď a ukládá konverzaci podle konfigurace webu.
