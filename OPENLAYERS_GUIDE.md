# OpenLayers Integration Guide

## Overview
OpenLayers is a powerful, open-source JavaScript library for displaying interactive maps in web browsers. It supports various map sources, projections, and interactive features.

## MapComponent Props

### `center` (Coordinate)
- **Type**: `[number, number]` (longitude, latitude)
- **Default**: `[0, 0]`
- **Description**: The center point of the map in longitude/latitude coordinates
- **Example**: `[-0.1276, 51.5074]` for London
- **Note**: Coordinates are automatically converted from EPSG:4326 (WGS84) to EPSG:3857 (Web Mercator)

### `zoom` (number)
- **Type**: `number`
- **Default**: `2`
- **Range**: Typically 0-28 (depends on tile source)
- **Description**: The initial zoom level of the map
- **Example**: `10` for city-level view, `2` for world view, `18` for street-level view

### `minZoom` (number)
- **Type**: `number`
- **Default**: `0`
- **Description**: Minimum allowed zoom level
- **Use case**: Prevent users from zooming out too far

### `maxZoom` (number)
- **Type**: `number`
- **Default**: `28`
- **Description**: Maximum allowed zoom level
- **Use case**: Prevent users from zooming in beyond available tile resolution

### `enableRotation` (boolean)
- **Type**: `boolean`
- **Default**: `true`
- **Description**: Allow map rotation with Alt+Shift+Drag or touch gestures
- **Use case**: Set to `false` for simpler map interactions

### `enableZoom` (boolean)
- **Type**: `boolean`
- **Default**: `true`
- **Description**: Enable/disable zoom interactions (mouse wheel, double-click, pinch)
- **Use case**: Set to `false` for static map displays

## OpenLayers Core Concepts

### 1. Map
The main container that holds all layers, views, and controls.

```typescript
import Map from 'ol/Map'

const map = new Map({
  target: 'map-container',
  layers: [...],
  view: new View({...})
})
```

### 2. View
Controls the map's center, zoom, rotation, and projection.

**Key Options**:
- `center`: Map center coordinates
- `zoom`: Zoom level
- `rotation`: Map rotation in radians
- `projection`: Coordinate system (default: EPSG:3857)
- `extent`: Limit map panning area
- `constrainResolution`: Snap to integer zoom levels

### 3. Layers
Different types of map content that can be stacked.

**Common Layer Types**:

#### TileLayer
For raster tiles (like OSM, Google Maps style)
```typescript
import TileLayer from 'ol/layer/Tile'
import OSM from 'ol/source/OSM'

new TileLayer({
  source: new OSM()
})
```

#### VectorLayer
For vector features (points, lines, polygons)
```typescript
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'

new VectorLayer({
  source: new VectorSource({
    features: [...]
  })
})
```

#### ImageLayer
For single static images
```typescript
import ImageLayer from 'ol/layer/Image'
```

### 4. Sources
Provide the actual map data for layers.

**Common Sources**:
- `OSM`: OpenStreetMap tiles (free)
- `XYZ`: Generic tile source with URL template
- `TileWMS`: Web Map Service tiles
- `VectorSource`: For vector features
- `Stamen`: Stamen map tiles
- `BingMaps`: Bing Maps tiles (requires API key)

### 5. Controls
UI elements for map interaction.

**Built-in Controls**:
- `Zoom`: Zoom in/out buttons
- `Attribution`: Data source credits
- `Rotate`: Reset rotation button
- `ScaleLine`: Distance scale
- `FullScreen`: Fullscreen toggle
- `OverviewMap`: Mini overview map
- `ZoomSlider`: Slider for zoom control

```typescript
import { defaults as defaultControls, ScaleLine } from 'ol/control'

controls: defaultControls().extend([
  new ScaleLine()
])
```

### 6. Interactions
User input handlers.

**Common Interactions**:
- `DragPan`: Pan map by dragging
- `MouseWheelZoom`: Zoom with mouse wheel
- `DoubleClickZoom`: Zoom on double-click
- `PinchZoom`: Touch pinch to zoom
- `DragRotate`: Rotate with Alt+Shift+Drag
- `Draw`: Draw features on map
- `Select`: Select features
- `Modify`: Modify feature geometry

### 7. Projections
Coordinate systems for map display.

**Common Projections**:
- `EPSG:3857`: Web Mercator (default, used by Google/OSM)
- `EPSG:4326`: WGS84 (latitude/longitude)
- Custom projections via proj4

```typescript
import { fromLonLat, toLonLat } from 'ol/proj'

// Convert from lon/lat to Web Mercator
const mercatorCoords = fromLonLat([lon, lat])

// Convert from Web Mercator to lon/lat
const lonLatCoords = toLonLat([x, y])
```

## Advanced Features

### Adding Markers/Features
```typescript
import Feature from 'ol/Feature'
import Point from 'ol/geom/Point'
import { Icon, Style } from 'ol/style'

const marker = new Feature({
  geometry: new Point(fromLonLat([lon, lat]))
})

marker.setStyle(new Style({
  image: new Icon({
    src: 'marker.png',
    scale: 0.5
  })
}))
```

### Custom Tile Sources
```typescript
import XYZ from 'ol/source/XYZ'

new TileLayer({
  source: new XYZ({
    url: 'https://tile.server.com/{z}/{x}/{y}.png',
    attributions: 'Map data © Provider'
  })
})
```

### Popups/Overlays
```typescript
import Overlay from 'ol/Overlay'

const popup = new Overlay({
  element: document.getElementById('popup'),
  positioning: 'bottom-center',
  stopEvent: false
})

map.addOverlay(popup)
```

### Event Handling
```typescript
map.on('click', (event) => {
  const coordinate = event.coordinate
  const lonLat = toLonLat(coordinate)
  console.log('Clicked at:', lonLat)
})

map.on('moveend', () => {
  const view = map.getView()
  console.log('Center:', view.getCenter())
  console.log('Zoom:', view.getZoom())
})
```

## Performance Tips

1. **Limit tile requests**: Set appropriate min/max zoom levels
2. **Use vector tiles**: For better performance with many features
3. **Cluster features**: Group nearby markers at lower zoom levels
4. **Lazy load layers**: Only add layers when needed
5. **Debounce events**: Throttle moveend/zoom events
6. **Use WebGL renderer**: For better performance with many features

## Common Use Cases

### 1. Location Tracking
```typescript
navigator.geolocation.watchPosition((pos) => {
  const coords = fromLonLat([pos.coords.longitude, pos.coords.latitude])
  map.getView().setCenter(coords)
})
```

### 2. Geocoding Integration
Combine with geocoding services (Nominatim, Google Geocoding) to search locations.

### 3. Route Display
Use VectorLayer with LineString geometry to show routes.

### 4. Heatmaps
Use Heatmap layer for density visualization.

### 5. Custom Styling
Apply custom styles to vector features based on properties.

## Resources

- **Official Docs**: https://openlayers.org/
- **Examples**: https://openlayers.org/en/latest/examples/
- **API Reference**: https://openlayers.org/en/latest/apidoc/
- **NPM Package**: https://www.npmjs.com/package/ol
