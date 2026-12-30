<script lang="ts">
  let { platform, language }: {platform:'odoo'|'sap'|'salesforce';language:'en'|'fr'}=$props()
</script>

<!-- Original, noninteractive illustrations. Forms are schematic; these are not vendor screenshots. -->
{#if platform==='odoo'}
  <svg viewBox="0 0 300 196" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="hero-odoo-sheet" x1="40" y1="8" x2="256" y2="178" gradientUnits="userSpaceOnUse">
        <stop stop-color="#ffe5f4" stop-opacity=".32"/>
        <stop offset=".45" stop-color="#e8c4e5" stop-opacity=".12"/>
        <stop offset="1" stop-color="#190e2e" stop-opacity=".36"/>
      </linearGradient>
      <linearGradient id="hero-odoo-tile" x1="32" y1="20" x2="204" y2="130" gradientUnits="userSpaceOnUse">
        <stop stop-color="#fff3df" stop-opacity=".88"/>
        <stop offset=".52" stop-color="#f0b7de" stop-opacity=".68"/>
        <stop offset="1" stop-color="#a274c3" stop-opacity=".42"/>
      </linearGradient>
      <linearGradient id="hero-odoo-rim" x1="76" y1="32" x2="262" y2="165" gradientUnits="userSpaceOnUse">
        <stop stop-color="#fff2e2" stop-opacity=".92"/>
        <stop offset=".35" stop-color="#ffe3f0" stop-opacity=".5"/>
        <stop offset="1" stop-color="#ddd0f9" stop-opacity=".12"/>
      </linearGradient>
      <linearGradient id="hero-odoo-ribbon" x1="65" y1="175" x2="287" y2="8" gradientUnits="userSpaceOnUse">
        <stop stop-color="#b372c8" stop-opacity="0"/>
        <stop offset=".50" stop-color="#fdb6ba" stop-opacity=".36"/>
        <stop offset=".75" stop-color="#f6c7dc" stop-opacity=".6"/>
        <stop offset="1" stop-color="#e0c3ff" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <path d="M6 171C74 210 136 154 158 104S230 27 307 25M0 184C70 224 149 167 177 105s82-59 133-59" stroke="url(#hero-odoo-ribbon)" stroke-width="1.2"/>
    <path d="M238-25C180 12 239 46 301 52V-25Z" fill="#fbc2cf" opacity=".18"/>
    <path d="M66 173C96 124 142 92 190 76 235 61 268 38 302 4" stroke="url(#hero-odoo-ribbon)" stroke-width="22" stroke-linecap="round" opacity=".6"/>
    <g transform="translate(71 15) rotate(-8 101 80)">
      <rect x="9" y="10" width="204" height="156" rx="17" fill="#2b1537" opacity=".4"/>
      <rect x="0" y="0" width="204" height="156" rx="16" fill="url(#hero-odoo-sheet)" stroke="url(#hero-odoo-rim)"/>
      <path d="M1 25H203" stroke="#fbe4fa" opacity=".32"/>
      <circle cx="13" cy="13" r="2.5" fill="#ffdcdd"/>
      <circle cx="21.5" cy="13" r="2.5" fill="#ffdcdd" opacity=".5"/>
      <circle cx="30" cy="13" r="2.5" fill="#ffdcdd" opacity=".3"/>
      <rect x="41" y="10.5" width="45" height="5" rx="2.5" fill="#fff" opacity=".22"/>
      <g transform="translate(14 39)">
        <rect width="76" height="65" rx="9" fill="url(#hero-odoo-tile)" stroke="#fff0f7" stroke-opacity=".62"/>
        <rect x="10" y="10" width="19" height="19" rx="6" fill="#6b386a" opacity=".87"/>
        <path d="M16 19h7m-7 4h5m-5-8h7" stroke="#fff4e6" stroke-width="1.4" stroke-linecap="round"/>
        <text x="35" y="23" fill="#321f44" font-size="10.5" font-weight="750">{language==='fr'?'Ventes':'Sales'}</text>
        <path d="M12 44h48m-48 9h29" stroke="#563150" stroke-width="3.2" stroke-linecap="round" opacity=".54"/>
      </g>
      <g transform="translate(98 39)">
        <rect width="91" height="65" rx="9" fill="#4c295a" fill-opacity=".72" stroke="#f3b6e5" stroke-opacity=".5"/>
        <circle cx="19" cy="19" r="9" fill="#bf87c6" opacity=".65"/>
        <path d="m15 19 3 3 5-6" stroke="#fdf0ff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        <text x="34" y="23" font-size="11" fill="#fff0ff" font-weight="700">CRM</text>
        <path d="M12 45h67" stroke="#e6b7f1" stroke-width="1.3" stroke-opacity=".4"/>
        <circle cx="15" cy="45" r="4.5" fill="#e8b1d8"/><circle cx="36" cy="45" r="4.5" fill="#eda1ad"/><circle cx="57" cy="45" r="4.5" fill="#ebd3c1"/><circle cx="77" cy="45" r="4.5" fill="#a6e4d0"/>
      </g>
      <rect x="14" y="114" width="175" height="27" rx="7" fill="#25162f" opacity=".36" stroke="#d6b6e1" stroke-opacity=".42"/>
      <path d="M27 127h35m8 0h38" stroke="#f7d8ee" stroke-width="3.2" stroke-linecap="round" opacity=".5"/>
      <path d="M152 127h24" stroke="#a6e6cc" stroke-width="4" stroke-linecap="round"/>
    </g>
  </svg>
{:else if platform==='sap'}
  <svg viewBox="0 0 300 196" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="hero-sap-sheet" x1="70" y1="29" x2="291" y2="178" gradientUnits="userSpaceOnUse">
        <stop stop-color="#d4f6ff" stop-opacity=".34"/>
        <stop offset="1" stop-color="#06275c" stop-opacity=".7"/>
      </linearGradient>
      <linearGradient id="hero-sap-rim" x1="72" y1="17" x2="266" y2="167" gradientUnits="userSpaceOnUse">
        <stop stop-color="#d8fbff" stop-opacity=".86"/><stop offset=".55" stop-color="#8de5ff" stop-opacity=".35"/><stop offset="1" stop-color="#b1dfff" stop-opacity=".14"/>
      </linearGradient>
      <linearGradient id="hero-sap-bars" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox">
        <stop stop-color="#e5ffff" stop-opacity=".96"/><stop offset="1" stop-color="#35b9e6" stop-opacity=".56"/>
      </linearGradient>
      <linearGradient id="hero-sap-prism" x1="131" y1="176" x2="293" y2="12" gradientUnits="userSpaceOnUse">
        <stop stop-color="#58cfea" stop-opacity=".08"/><stop offset=".68" stop-color="#8ce5fd" stop-opacity=".36"/><stop offset="1" stop-color="#d3fcff" stop-opacity=".72"/>
      </linearGradient>
    </defs>
    <path d="M70 196L179 27 237 126 300 16V196Z" fill="url(#hero-sap-prism)"/>
    <path d="M125 196 249 0h51v48L207 196Z" fill="#7de1ef" opacity=".11"/>
    <path d="M97 194 232-9M107 194 242-9M123 194 258-9" stroke="#e1fdff" stroke-opacity=".2"/>
    <g transform="translate(62 21) rotate(-8 102 77)">
      <rect x="9" y="9" width="207" height="151" rx="15" fill="#072753" opacity=".43"/>
      <rect width="207" height="151" rx="15" fill="url(#hero-sap-sheet)" stroke="url(#hero-sap-rim)"/>
      <path d="M1 24H206" stroke="#bbf5ff" opacity=".27"/>
      <rect x="13" y="10" width="53" height="5" rx="2.5" fill="#d9faff" opacity=".4"/>
      <circle cx="190" cy="12" r="3" fill="#e6fcff" opacity=".6"/>
      <rect x="13" y="35" width="93" height="101" rx="8" fill="#092b61" fill-opacity=".5" stroke="#9ce9ff" stroke-opacity=".32"/>
      <path d="M24 48h41m-41 8h23" stroke="#d9faff" stroke-width="3" stroke-linecap="round" opacity=".55"/>
      <path d="M25 121h69M25 100h69M25 79h69" stroke="#d8f6ff" stroke-opacity=".15" stroke-dasharray="2 3"/>
      <rect x="31" y="102" width="10" height="19" rx="2" fill="url(#hero-sap-bars)"/>
      <rect x="46" y="93" width="10" height="28" rx="2" fill="url(#hero-sap-bars)"/>
      <rect x="61" y="86" width="10" height="35" rx="2" fill="url(#hero-sap-bars)"/>
      <rect x="76" y="70" width="10" height="51" rx="2" fill="url(#hero-sap-bars)"/>
      <rect x="113" y="35" width="81" height="48" rx="8" fill="#d4f6ff" fill-opacity=".24" stroke="#c7f6ff" stroke-opacity=".5"/>
      <path d="m129 68 12-10 11 5 16-14 11 4" stroke="#e7fdff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="113" y="91" width="81" height="45" rx="8" fill="#0b3c82" fill-opacity=".58" stroke="#9ae7ff" stroke-opacity=".4"/>
      <path d="M124 103h35m-35 9h54m-54 9h44" stroke="#bbf2ff" stroke-width="3" stroke-linecap="round" opacity=".59"/>
      <circle cx="182" cy="103" r="3.4" fill="#a9fbdc"/>
    </g>
  </svg>
{:else}
  <svg viewBox="0 0 300 196" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="hero-sf-cloud" x1="111" y1="164" x2="266" y2="8" gradientUnits="userSpaceOnUse">
        <stop stop-color="#65c9ef" stop-opacity=".05"/><stop offset=".6" stop-color="#78e3ee" stop-opacity=".32"/><stop offset="1" stop-color="#d6f5ff" stop-opacity=".72"/>
      </linearGradient>
      <linearGradient id="hero-sf-sheet" x1="46" y1="32" x2="263" y2="168" gradientUnits="userSpaceOnUse">
        <stop stop-color="#defcff" stop-opacity=".32"/><stop offset="1" stop-color="#0b335d" stop-opacity=".64"/>
      </linearGradient>
      <linearGradient id="hero-sf-rim" x1="74" y1="19" x2="275" y2="163" gradientUnits="userSpaceOnUse">
        <stop stop-color="#effdff" stop-opacity=".86"/><stop offset=".55" stop-color="#a7f0ef" stop-opacity=".4"/><stop offset="1" stop-color="#d0f6ff" stop-opacity=".12"/>
      </linearGradient>
    </defs>
    <path d="M7 183C94 220 155 150 166 95 179 41 220 16 306 23L300 59C258 48 213 79 206 113 192 181 146 214 112 215Z" fill="url(#hero-sf-cloud)"/>
    <path d="M21 182C87 204 165 168 178 106S249 33 310 39M38 191C109 213 177 178 192 118s58-79 120-60" stroke="#cefbff" stroke-width="1.25" stroke-opacity=".4"/>
    <path d="M167 2C196 18 200 43 230 45 267 47 284 23 303 31V0Z" fill="#9bf7f2" opacity=".13"/>
    <!-- A flowing lead → opportunity visual, deliberately not another dashboard window. -->
    <path d="M52 158C91 154 96 90 150 94S203 132 257 57" stroke="#d8fff7" stroke-opacity=".55" stroke-width="1.7" stroke-linecap="round" stroke-dasharray="2 6"/>
    <circle cx="83" cy="136" r="5" fill="#b0f9f0" stroke="#e7fffa" stroke-opacity=".8"/>
    <circle cx="260" cy="54" r="5.3" fill="#b0f9f0" stroke="#e7fffa" stroke-opacity=".8"/>
    <g transform="translate(111 29) rotate(-9 77 35)">
      <rect x="7" y="7" width="154" height="77" rx="19" fill="#092f43" opacity=".42"/>
      <rect width="154" height="77" rx="19" fill="url(#hero-sf-sheet)" stroke="url(#hero-sf-rim)"/>
      <circle cx="34" cy="35" r="18" fill="#bdf7f1" fill-opacity=".76" stroke="#ddfff7" stroke-opacity=".8"/>
      <circle cx="34" cy="31" r="5.5" fill="#246f80"/>
      <path d="M23 44c1.9-8 20.1-8 22 0" fill="#246f80"/>
      <path d="M64 23H131M64 34h44" stroke="#e1fffa" stroke-width="3.3" stroke-linecap="round" opacity=".92"/>
      <path d="M64 50h50" stroke="#b6f6ee" stroke-width="3" stroke-linecap="round" opacity=".62"/>
      <circle cx="136" cy="55" r="5" fill="#d9fff2"/>
    </g>
    <g transform="translate(68 111) rotate(-9 85 25)">
      <rect x="7" y="7" width="181" height="51" rx="14" fill="#0a304e" opacity=".4"/>
      <rect width="181" height="51" rx="14" fill="#073f54" fill-opacity=".64" stroke="#a5f7ee" stroke-opacity=".69"/>
      <path d="M18 15h82" stroke="#abf0eb" stroke-width="3" stroke-linecap="round" opacity=".55"/>
      <path d="M18 32h23m11 0h24m11 0h27" stroke="#b1eadf" stroke-width="5" stroke-linecap="round" opacity=".88"/>
      <path d="m45 29 3 3-3 3m34-6 3 3-3 3" stroke="#e4fff9" stroke-width="1.5" stroke-linecap="round"/>
      <circle cx="151" cy="25.5" r="16" fill="#d6fff0" fill-opacity=".8" stroke="#e6fff9" stroke-opacity=".8"/>
      <path d="m144 25 5 5 10-11" stroke="#176778" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
  </svg>
{/if}
