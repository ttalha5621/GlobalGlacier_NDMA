import React, { useEffect, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { FaPause, FaPlay } from 'react-icons/fa';
import ReactDOMServer from 'react-dom/server';
import { Col, Container, Row } from 'react-bootstrap';

mapboxgl.accessToken = 'pk.eyJ1IjoiZW5ncmtpIiwiYSI6ImNrc29yeHB2aDBieDEydXFoY240bXExcWoifQ.WS7GVtVGZb4xgHn9dleszQ';

const Home = () => {
    const mapRef = useRef(null);
    const intervalId = useRef(null);
    const userInteracting = useRef(false);
    const [isPlaying, setIsPlaying] = useState(true);
    const [is3D, setIs3D] = useState(true);

    useEffect(() => {
        const map = new mapboxgl.Map({
            container: 'map',
            style: 'mapbox://styles/mapbox/standard-satellite',
            zoom: 1.5,
            center: [-70.9202089, 70.52111],
            projection: is3D ? 'globe' : 'mercator'
        });

        mapRef.current = map;

        // Add Mapbox controls
        map.addControl(new mapboxgl.NavigationControl(), 'top-right');
        map.addControl(new mapboxgl.FullscreenControl(), 'top-left');

        map.on('load', () => {
            map.addSource('seasurfacecurrent', {
                'type': 'raster',
                'tiles': [
                    'https://gibs.earthdata.nasa.gov/wms/epsg3857/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&LAYERS=MERRA2_Snow_Depth_Over_Glaciated_Surface_Monthly&VERSION=1.3.0&FORMAT=image/png&TRANSPARENT=true&WIDTH=256&HEIGHT=256&CRS=EPSG:3857&BBOX={bbox-epsg-3857}'
                ],
                'tileSize': 512
            });

            map.addLayer({
                'id': 'seasurfacecurrent',
                'type': 'raster',
                'source': 'seasurfacecurrent',
                'paint': { 'raster-opacity': 0.85 },
            });
            map.setLayoutProperty('seasurfacecurrent', 'visibility', 'visible');

            const togglePlayPause = () => {
                setIsPlaying(!isPlaying);
                if (!isPlaying) {
                    userInteracting.current = false;
                }
            };

            // Add play/pause button to the map
            const playPauseButton = document.createElement('button');
            playPauseButton.className = 'mapboxgl-ctrl-icon mapboxgl-ctrl-play-pause';
            playPauseButton.type = 'button';
            playPauseButton.onclick = togglePlayPause;
            playPauseButton.innerHTML = ReactDOMServer.renderToString(isPlaying ? <FaPause /> : <FaPlay />);

            const playPauseControl = document.createElement('div');
            playPauseControl.className = 'mapboxgl-ctrl mapboxgl-ctrl-group';
            playPauseControl.appendChild(playPauseButton);

            map.addControl({
                onAdd: () => playPauseControl,
                onRemove: () => playPauseControl.parentNode.removeChild(playPauseControl)
            }, 'top-right');

            const toggleProjection = () => {
                setIs3D(!is3D);
                if (is3D) {
                    map.setProjection('mercator');
                    map.setZoom(1.5); // Set zoom to 1 when switching to 2D
                } else {
                    map.setProjection('globe');
                }
            };

            const projectionButton = document.createElement('button');
            projectionButton.className = 'mapboxgl-ctrl-icon mapboxgl-ctrl-projection-toggle';
            projectionButton.type = 'button';
            projectionButton.onclick = toggleProjection;
            projectionButton.innerHTML = is3D ? '2D' : '3D';

            const projectionControl = document.createElement('div');
            projectionControl.className = 'mapboxgl-ctrl mapboxgl-ctrl-group';
            projectionControl.appendChild(projectionButton);

            map.addControl({
                onAdd: () => projectionControl,
                onRemove: () => projectionControl.parentNode.removeChild(projectionControl)
            }, 'top-left');
        });

        const secondsPerRevolution = 120;
        const maxSpinZoom = 10;
        const slowSpinZoom = 1;

        const spinGlobe = () => {
            const zoom = map.getZoom();
            if (isPlaying && !userInteracting.current && zoom < maxSpinZoom) {
                let distancePerSecond = 360 / secondsPerRevolution;
                if (zoom > slowSpinZoom) {
                    const zoomDif = (maxSpinZoom - zoom) / (maxSpinZoom - slowSpinZoom);
                    distancePerSecond *= zoomDif;
                }
                const center = map.getCenter();
                center.lng -= distancePerSecond;
                map.easeTo({ center, duration: 1000, easing: (n) => n });
            }
        };

        intervalId.current = setInterval(spinGlobe, 1000);

        const handleMouseDown = () => {
            if (!isPlaying) {
                userInteracting.current = true;
            }
        };

        const handleMouseUp = () => {
            if (!isPlaying) {
                userInteracting.current = false;
                spinGlobe();
            }
        };

        map.on('mousedown', handleMouseDown);
        map.on('mouseup', handleMouseUp);
        map.on('dragend', handleMouseUp);
        map.on('pitchend', handleMouseUp);
        map.on('rotateend', handleMouseUp);
        map.on('moveend', spinGlobe);

        return () => {
            clearInterval(intervalId.current);
            map.off('mousedown', handleMouseDown);
            map.off('mouseup', handleMouseUp);
            map.off('dragend', handleMouseUp);
            map.off('pitchend', handleMouseUp);
            map.off('rotateend', handleMouseUp);
            map.off('moveend', spinGlobe);
            map.remove();
        };
    }, [isPlaying, is3D]);
    return (
        <>
            <Container fluid>
                <Row className='px-2'>
                    <Col md={12} className='px-3'>
                        <div id="map" className='mt-3 pt-3 i-border position-relative' style={{
                            width: '100%',
                            height: '75vh',
                            borderRadius: '10px'
                        }}>
                        </div>
                    </Col>
                </Row>
            </Container >
        </>
    )
}

export default Home