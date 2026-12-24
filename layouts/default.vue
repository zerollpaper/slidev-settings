<script setup lang="ts">
import { useNav } from '@slidev/client'
import { computed } from 'vue'

const { slides } = useNav()
const hasCover = computed(() => {
  const first = slides.value[0]?.meta.slide.frontmatter
  return (first?.layout || first?.defaults?.layout || 'cover') === 'cover'
})

defineProps<{
  frontmatter?: { lang?: string }
}>()
</script>

<template>
  <main class="slidev-layout seminar" :lang="frontmatter?.lang ?? 'ja'">
    <slot />
    <footer class="seminar-page-number" aria-label="スライド番号">{{ hasCover ? $page - 1 : $page }}</footer>
  </main>
</template>
