<script setup lang="ts">
defineProps<{
  frontmatter?: { lang?: string }
}>()
</script>

<template>
  <main class="slidev-layout seminar seminar-cover" :lang="frontmatter?.lang ?? 'ja'">
    <slot />
  </main>
</template>
