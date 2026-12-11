<script setup lang="ts">
defineProps<{
  frontmatter?: { lang?: string }
}>()
</script>

<template>
  <main class="slidev-layout seminar" :lang="frontmatter?.lang ?? 'ja'">
    <slot />
    <footer class="seminar-page-number" aria-label="スライド番号">{{ $page }}</footer>
  </main>
</template>
