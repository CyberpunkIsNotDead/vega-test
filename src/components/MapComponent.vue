<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch, computed } from 'vue'
import Map from 'ol/Map'
import View from 'ol/View'
import TileLayer from 'ol/layer/Tile'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import OSM from 'ol/source/OSM'
import { fromLonLat, toLonLat } from 'ol/proj'
import Feature from 'ol/Feature'
import Point from 'ol/geom/Point'
import { Style, Stroke, Icon } from 'ol/style'
import { useFlightSimulation } from '@/composables/useFlightSimulation'
import Api from '@/api/Api'
import type { RoutePoint } from '@/api/Api'
import 'ol/ol.css'

// flight simulation state and methods
const {
  routeLineString,
  planePosition,
  planeRotation,
  isReady,
  isRunning,
  loadRoute,
  setSpeed,
  startSimulation,
  pauseSimulation,
  resetSimulation,
} = useFlightSimulation()

// component state
const mapContainer = ref<HTMLDivElement | null>(null)
const speedKmH = ref(300)
const isLoading = ref(false)

// update speed in real-time when input changes
watch(speedKmH, (speed) => {
  setSpeed(speed)
})

// convert plane position to lat/lon coordinates
const currentLatLon = computed(() => {
  if (!planePosition.value) return null
  const [lon, lat] = toLonLat(planePosition.value)
  return {
    lat: lat.toFixed(6),
    lon: lon.toFixed(6),
  }
})

// openlayers map objects
let map: Map | null = null
let routeLayer: VectorLayer<VectorSource> | null = null
let positionLayer: VectorLayer<VectorSource> | null = null
let planeFeature: Feature | null = null

// initialize map
onMounted(() => {
  if (!mapContainer.value) return

  // create layer for route line
  routeLayer = new VectorLayer({
    source: new VectorSource(),
    style: new Style({
      stroke: new Stroke({
        color: '#646cff',
        width: 3,
      }),
    }),
  })

  // create layer for plane marker
  positionLayer = new VectorLayer({
    source: new VectorSource(),
  })

  // create map with layers
  map = new Map({
    target: mapContainer.value,
    layers: [
      new TileLayer({
        source: new OSM(),
      }),
      routeLayer,
      positionLayer,
    ],
    view: new View({
      center: fromLonLat([30.3141, 59.9386]),
      zoom: 11,
      minZoom: 2,
      maxZoom: 18,
      constrainResolution: true,
    }),
    controls: [],
  })
})

// draw route line when linestring changes
watch(routeLineString, (ls) => {
  if (!routeLayer) return

  const source = routeLayer.getSource()
  source?.clear()

  if (!ls) return

  source?.addFeature(new Feature({ geometry: ls }))

  // fit map view to route
  if (map) {
    map.getView().fit(ls, {
      padding: [50, 50, 50, 50],
      maxZoom: 11,
    })
  }
})

// track last rotation to avoid recreating style on every tick
let lastRotation: number | null = null

// update plane position on map
watch(planePosition, (position) => {
  if (!positionLayer) return

  // clear icon if no position (reset)
  if (!position) {
    positionLayer.getSource()?.clear()
    planeFeature = null
    lastRotation = null
    return
  }

  // create or update plane feature
  if (!planeFeature) {
    planeFeature = new Feature({ geometry: new Point(position) })
    const source = positionLayer.getSource()
    source?.clear()
    source?.addFeature(planeFeature)
  } else {
    planeFeature.setGeometry(new Point(position))
  }
})

// update plane icon rotation only when it changes
watch(planeRotation, (rotation) => {
  if (!planeFeature || rotation === lastRotation) return
  lastRotation = rotation

  planeFeature.setStyle(
    new Style({
      image: new Icon({
        src: '/plane.png',
        scale: 0.5,
        anchor: [0.5, 0.5],
        rotation: rotation || 0,
      }),
    })
  )
})

// load route from api
const handleLoadRoute = async () => {
  isLoading.value = true
  resetSimulation()

  try {
    const route = await Api.getRoute()
    const coordinates = route.map((p: RoutePoint) => fromLonLat([p.lon, p.lat]))
    loadRoute(coordinates)
  } finally {
    isLoading.value = false
  }
}

// start simulation with current speed
const handleStart = () => {
  if (!isReady.value) return
  startSimulation(speedKmH.value)
}

// cleanup on unmount
onUnmounted(() => {
  map?.setTarget(undefined)
  map = null
  routeLayer = null
  positionLayer = null
  planeFeature = null
})
</script>

<template>
  <div class="map-wrapper">
    <div class="controls">
      <button
        :disabled="isLoading"
        class="btn btn-load"
        @click="handleLoadRoute"
      >
        {{ isLoading ? 'Загрузка...' : 'Загрузить маршрут' }}
      </button>

      <label class="speed-label">
        Скорость, км/ч
        <input
          v-model.number="speedKmH"
          type="number"
          min="1"
          class="speed-input"
        />
      </label>

      <button
        :disabled="!isReady || isRunning"
        class="btn btn-start"
        @click="handleStart"
      >
        Старт
      </button>

      <button
        :disabled="!isRunning"
        class="btn btn-pause"
        @click="pauseSimulation"
      >
        Пауза
      </button>

      <button
        :disabled="!isReady"
        class="btn btn-reset"
        @click="resetSimulation"
      >
        Сброс
      </button>

      <div v-if="currentLatLon" class="position-display">
        <span class="position-label">Текущая позиция:</span>

        <span class="position-coords"
          >{{ currentLatLon.lat }}, {{ currentLatLon.lon }}</span
        >
      </div>
    </div>

    <div ref="mapContainer" class="map-container"></div>
  </div>
</template>

<style scoped>
.map-wrapper {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.map-container {
  flex: 1;
  width: 100%;
}

.controls {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: #1a1a1a;
  border-top: 1px solid #333;
}

.speed-label {
  display: flex;
  align-items: center;
  gap: 8px;
  color: rgba(255, 255, 255, 0.87);
  font-size: 14px;
}

.speed-input {
  width: 80px;
  padding: 6px 8px;
  border: 1px solid #444;
  border-radius: 4px;
  background: #2a2a2a;
  color: rgba(255, 255, 255, 0.87);
  font-size: 14px;
}

.btn {
  padding: 6px 20px;
  color: #fff;
  border: none;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
  transition: background 0.2s;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-load {
  background: #42b883;
}

.btn-load:hover:not(:disabled) {
  background: #33a06f;
}

.btn-start {
  background: #646cff;
}

.btn-start:hover:not(:disabled) {
  background: #535bf2;
}

.btn-pause {
  background: #f59e0b;
}

.btn-pause:hover:not(:disabled) {
  background: #d97706;
}

.btn-reset {
  background: #ef4444;
}

.btn-reset:hover:not(:disabled) {
  background: #dc2626;
}

.position-display {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
  padding: 6px 12px;
  background: #2a2a2a;
  border-radius: 4px;
  border: 1px solid #444;
}

.position-label {
  color: rgba(255, 255, 255, 0.6);
  font-size: 13px;
}

.position-coords {
  color: #42b883;
  font-size: 13px;
  font-family: monospace;
  font-weight: 500;
}
</style>
