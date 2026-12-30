<script lang="ts">
  import { odooVersions, versionInfo, releaseNotes, type OdooVersion } from '../lib/odooVersion'
  import type { Language } from '../lib/i18n'
  let { version, language, onChange }: { version:OdooVersion; language:Language; onChange:(version:OdooVersion)=>void } = $props()
  const t=(en:string,fr:string)=>language==='fr'?fr:en
</script>
<section class="version-bar" data-testid="odoo-version-selector" aria-label={t('Choose Odoo version','Choisir la version Odoo')}>
  <div class="version-head">
    <div><strong>{t('Odoo version','Version Odoo')}</strong><p>{t('Learn the core once. Compare real differences by release.','Apprenez le tronc commun une fois. Comparez les différences réelles par version.')}</p></div>
    <div class="version-options" role="group" aria-label={t('Odoo major versions','Versions majeures Odoo')}>
      {#each odooVersions as item}
        <button type="button" data-testid={'odoo-version-'+item} class={{chosen:version===item}} aria-pressed={version===item} onclick={()=>onChange(item)}>{item}.0{#if item==='20'}<span>{t('Latest','Récente')}</span>{/if}</button>
      {/each}
    </div>
  </div>
  <div class="version-caption">
    <span data-testid="odoo-version-summary"><b>Odoo {version}.0</b> · {versionInfo[version][language]}</span>
    <a href={releaseNotes(version)} target="_blank" rel="noopener noreferrer">{t('Release notes','Notes de version')} ↗</a>
  </div>
</section>
<style>
  .version-bar{margin:0 0 18px;border:1px solid var(--border,#ddd5df);border-radius:12px;background:var(--surface,#fff);overflow:hidden;box-shadow:0 2px 8px #38273908}
  .version-head{display:flex;justify-content:space-between;gap:16px;align-items:center;padding:15px 18px}
  .version-head strong{font-size:15px;color:inherit}.version-head p{font-size:13px;margin:4px 0 0;color:var(--muted,#665e69);line-height:1.45}
  .version-options{display:flex;gap:4px;border:1px solid #baa6b5;padding:4px;border-radius:9px;flex-shrink:0;background:#875a7b09}
  .version-options button{display:flex;align-items:center;justify-content:center;gap:5px;padding:8px 11px;border:none;color:inherit;background:transparent;font:inherit;font-size:14px;font-weight:700;border-radius:5px;min-height:38px;cursor:pointer}
  .version-options button span{font-size:10px;font-weight:600;opacity:.85}.version-options button.chosen{background:#875a7b;color:white;box-shadow:0 1px 4px #35233b26}.version-options button:focus-visible{outline:2px solid #187e90;outline-offset:2px}
  .version-caption{border-top:1px solid var(--border,#ddd5df);background:#875a7b08;padding:10px 18px;display:flex;justify-content:space-between;gap:10px;font-size:12px;line-height:1.5}.version-caption a{color:inherit;text-decoration:underline;text-underline-offset:3px;white-space:nowrap}
  :global([data-theme="dark"]) .version-bar{background:#242b38;border-color:#424657}
  :global([data-theme="dark"]) .version-head p{color:#c9cbd4}
  :global([data-theme="dark"]) .version-options{border-color:#6c6578}
  :global([data-theme="dark"]) .version-options button.chosen{background:#8e5d85}
  :global([data-theme="dark"]) .version-caption{border-color:#424657}
  @media(max-width:680px){.version-head{flex-direction:column;align-items:stretch;gap:10px;padding:12px}.version-options{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));flex-shrink:1}.version-options button{padding:7px 3px;font-size:13px;min-width:0;flex-wrap:wrap;line-height:1.1}.version-options button span{font-size:9px}.version-caption{flex-wrap:wrap;padding:10px 12px}}
</style>
