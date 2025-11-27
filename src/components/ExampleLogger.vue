<script setup lang="ts">
import { ref } from 'vue'
import log from '@/utils/logger'

const message = ref('')
const isLoading = ref(false)

const handleLogTrace = () => {
  log.trace('Trace message - lowest logging level')
}

const handleLogDebug = () => {
  log.debug('Debug message - developer information')
}

const handleLogInfo = () => {
  log.info('Info message - standard information')
}

const handleLogWarn = () => {
  log.warn('Warning message - will be sent to Sentry in PROD')
}

const handleLogError = () => {
  log.error('Error message - will be sent to Sentry in PROD', new Error('Test error'))
}

const handleSimulateApiCall = async () => {
  isLoading.value = true
  log.info('Starting data save...')

  try {
    await new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Simulated API error')), 1000)
    )
    log.info('Save completed successfully')
  } catch (error) {
    log.error('Error while saving data', error)
    message.value = 'An error occurred!'
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="example-logger">
    <h2>Logger Demo</h2>
    <p class="info">
      In DEV mode all logs are visible in the console.<br />
      In PROD mode only warn/error are sent to Sentry.
    </p>

    <div class="buttons">
      <button type="button" @click="handleLogTrace">log.trace()</button>
      <button type="button" @click="handleLogDebug">log.debug()</button>
      <button type="button" @click="handleLogInfo">log.info()</button>
      <button type="button" class="warn" @click="handleLogWarn">log.warn()</button>
      <button type="button" class="error" @click="handleLogError">log.error()</button>
    </div>

    <div class="api-demo">
      <button type="button" :disabled="isLoading" @click="handleSimulateApiCall">
        {{ isLoading ? 'Loading...' : 'Simulate API error' }}
      </button>
      <p v-if="message" class="error-message">{{ message }}</p>
    </div>
  </div>
</template>

<style scoped>
.example-logger {
  padding: 2rem;
  max-width: 600px;
  margin: 0 auto;
}

.info {
  color: #666;
  font-size: 0.9rem;
  margin-bottom: 1.5rem;
}

.buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 2rem;
}

button {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  background: #42b883;
  color: white;
  font-size: 0.9rem;
}

button:hover {
  opacity: 0.9;
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

button.warn {
  background: #e6a700;
}

button.error {
  background: #e53935;
}

.api-demo {
  border-top: 1px solid #eee;
  padding-top: 1.5rem;
}

.error-message {
  color: #e53935;
  margin-top: 1rem;
}
</style>
