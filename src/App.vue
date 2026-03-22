<script setup lang="ts">
// main app component - just a container for the map
import MapComponent from './components/MapComponent.vue'
</script>

<template>
  <div class="app">
    <MapComponent />
  </div>
</template>

<style scoped>
/* fullscreen container */
.app {
  width: 100vw;
  height: 100vh;
}
</style>
