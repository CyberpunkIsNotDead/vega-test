// constants for time and tick calculations
const MILLISECONDS_IN_HOUR = 60 * 60 * 1000
const INTERVAL_STEP = 100

class FlightSimulator {
  private _totalDistanceMeters = 0
  private _speedKmH: number
  private _interval?: ReturnType<typeof setInterval>
  private _isPaused = false

  constructor(
    speedKmH: number = 300,
    public maxDistance: number = 10_000,
    public onTotalDistanceChangeCallback: (
      totalDistance: number
    ) => void = () => {},
    public onComplete: () => void = () => {}
  ) {
    this._speedKmH = speedKmH
  }

  // getter/setter for speed with automatic conversion
  public get speedKmH(): number {
    return this._speedKmH
  }

  public set speedKmH(value: number) {
    this._speedKmH = value
  }

  // calculate speed in meters per millisecond
  private get _speedMetersPerMillisecond(): number {
    return (this._speedKmH * 1000) / MILLISECONDS_IN_HOUR
  }

  // start or resume simulation
  public start() {
    // stop any existing interval
    if (this._interval) {
      clearInterval(this._interval)
      this._interval = undefined
    }

    // if not paused, reset to beginning
    if (!this._isPaused) {
      this._totalDistanceMeters = 0
    }
    this._isPaused = false

    this.onTotalDistanceChangeCallback(this._totalDistanceMeters)

    // check if already at destination
    if (this._totalDistanceMeters >= this.maxDistance) {
      this._totalDistanceMeters = this.maxDistance
      this.onTotalDistanceChangeCallback(this._totalDistanceMeters)
      return
    }

    // start interval tick
    this._interval = setInterval(this._tick, INTERVAL_STEP)
  }

  // pause simulation (keeps current position)
  public pause() {
    if (this._interval) {
      clearInterval(this._interval)
      this._interval = undefined
      this._isPaused = true
    }
  }

  // stop simulation interval
  public stop() {
    if (this._interval) {
      clearInterval(this._interval)
      this._interval = undefined
    }
  }

  // reset simulation to start
  public reset() {
    this.stop()
    this._totalDistanceMeters = 0
    this._isPaused = false
  }

  // called every interval step
  private _tick = () => {
    this._move()

    // stop when destination reached
    if (this._totalDistanceMeters >= this.maxDistance) {
      this.stop()
      this.onTotalDistanceChangeCallback(this._totalDistanceMeters)
      this.onComplete()
      return
    }

    this.onTotalDistanceChangeCallback(this._totalDistanceMeters)
  }

  // calculate next position
  private _move() {
    const step = this._speedMetersPerMillisecond * INTERVAL_STEP

    this._totalDistanceMeters = Math.min(
      this._totalDistanceMeters + step,
      this.maxDistance
    )
  }
}

export { FlightSimulator }
