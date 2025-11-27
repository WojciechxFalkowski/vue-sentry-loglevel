<script setup lang="ts">
import log from 'loglevel';
import { onMounted } from 'vue';
import ExampleLogger from './components/ExampleLogger.vue';

onMounted(() => {
  // myUndefinedFunction();
})


</script>

<template>
  <ExampleLogger />
</template>

<style scoped></style>
