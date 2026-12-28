<script lang="ts">
  let { name, size = 20 }: { name: string; size?: number } = $props()
</script>
<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  {#if name === 'logo'}<path d="M3 5.6 12 2l9 3.6v12.8L12 22l-9-3.6Z"/><path d="m3 5.6 9 3.6 9-3.6M12 9.2V22M7.5 7.4l9-3.6"/>
  {:else if name === 'home'}<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
  {:else if name === 'book'}<path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1ZM12 6v14"/>
  {:else if name === 'chart'}<path d="M4 20V4M4 20h16M8 16v-5m5 5V8m5 8V5"/>
  {:else if name === 'help'}<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4m0 4h.01"/>
  {:else if name === 'arrow'}<path d="M4 12h15m-6-6 6 6-6 6"/>
  {:else if name === 'back'}<path d="M20 12H5m6-6-6 6 6 6"/>
  {:else if name === 'clock'}<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>
  {:else if name === 'check'}<path d="m5 12 4 4L19 6"/>
  {:else if name === 'file'}<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6M9 16h6"/>
  {:else if name === 'box'}<path d="M3 7 12 3l9 4v10l-9 4-9-4V7Zm0 0 9 4 9-4M12 11v10"/>
  {:else if name === 'wallet'}<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18m-4 5h1"/>
  {:else if name === 'user'}<circle cx="12" cy="7" r="3"/><path d="M5 20v-3a7 7 0 0 1 14 0v3"/>
  {:else if name === 'external'}<path d="M14 3h7v7M21 3l-9 9m7 2v7H3V5h7"/>
  {:else if name === 'upload'}<path d="M12 16V4m-5 5 5-5 5 5M4 17v4h16v-4"/>
  {:else if name === 'download'}<path d="M12 4v12m-5-5 5 5 5-5M4 17v4h16v-4"/>
  {:else if name === 'reset'}<path d="M5 8a8 8 0 1 1-1 8M5 8v-5m0 5h5"/>
  {:else if name === 'light'}<path d="M9 18h6m-5 3h4M8 15c0-2-3-3-3-7a7 7 0 1 1 14 0c0 4-3 5-3 7"/>
  {:else if name === 'code'}<path d="m9 6-6 6 6 6m6-12 6 6-6 6"/>
  {:else if name === 'layers'}<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>
  {:else if name === 'chevron'}<path d="m9 18 6-6-6-6"/>
  {:else if name === 'alert'}<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 4h.01"/>
  {:else if name === 'menu'}<path d="M3 6h18M3 12h18M3 18h18"/>
  {:else if name === 'x'}<path d="m6 6 12 12M6 18 18 6"/>
  {/if}
</svg>
