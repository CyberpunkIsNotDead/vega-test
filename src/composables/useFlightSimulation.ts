import { ref, shallowRef, onUnmounted } from 'vue'
import { getLength } from 'ol/sphere'
import type { Coordinate } from 'ol/coordinate'
import LineString from 'ol/geom/LineString'
import { FlightSimulator } from '@/features/flightSimulator'

const useFlightSimulation = () => {
  const routeLineString = shallowRef<LineString | null>(null)
  const planePosition = ref<Coordinate | undefined>(undefined)
  const planeRotation = ref(0)
  const totalMeters = ref(0)
  const isReady = ref(false)
  const isRunning = ref(false)

  let totalDistance = 0
  let simulator: FlightSimulator | null = null
  let currentSpeed = 300

  // load route and create simulator
  const loadRoute = (coordinates: Coordinate[]) => {
    // stop previous simulator if running
    simulator?.stop()

    if (coordinates.length === 0) {
      routeLineString.value = null
      isReady.value = false
      return
    }

    const ls = new LineString(coordinates)
    routeLineString.value = ls
    totalDistance = getLength(ls)

    // create new simulator
    simulator = new FlightSimulator(
      currentSpeed,
      totalDistance,
      (meters: number) => {
        totalMeters.value = meters

        const fraction = Math.min(meters / totalDistance, 1)
        const coordinate = ls.getCoordinateAt(fraction)

        // only update rotation if not at the end
        if (fraction < 1) {
          const aheadFraction = Math.min(fraction + 0.001, 1)
          const ahead = ls.getCoordinateAt(aheadFraction)
          planeRotation.value = -Math.atan2(
            ahead[1] - coordinate[1],
            ahead[0] - coordinate[0]
          )
        }

        planePosition.value = coordinate
      },
      // on simulation complete
      () => {
        isRunning.value = false
      }
    )

    isReady.value = true
  }

  // update speed on the fly
  const setSpeed = (speedKmH: number) => {
    if (isNaN(speedKmH) || speedKmH <= 0) return
    currentSpeed = speedKmH
    if (simulator) {
      simulator.speedKmH = speedKmH
    }
  }

  // start or resume simulation with current or new speed
  const startSimulation = (speedKmH: number) => {
    if (!simulator) return

    setSpeed(speedKmH)
    simulator.start()
    isRunning.value = true
  }

  const pauseSimulation = () => {
    simulator?.pause()
    isRunning.value = false
  }

  const resetSimulation = () => {
    simulator?.reset()
    totalMeters.value = 0
    planePosition.value = undefined
    isRunning.value = false
  }

  onUnmounted(() => {
    simulator?.stop()
    simulator = null
  })

  return {
    routeLineString,
    planePosition,
    planeRotation,
    totalMeters,
    isReady,
    isRunning,
    loadRoute,
    setSpeed,
    startSimulation,
    pauseSimulation,
    resetSimulation,
  }
}

export { useFlightSimulation }
