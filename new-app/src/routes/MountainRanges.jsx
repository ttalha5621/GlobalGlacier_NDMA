import { useEffect, useRef, useState } from 'react'
import { Col, Container, Row } from 'react-bootstrap'
import { FaPause, FaPlay, FaEye, FaEyeSlash } from 'react-icons/fa';
import ReactDOMServer from 'react-dom/server';

import mapboxgl from 'mapbox-gl';
mapboxgl.accessToken = 'pk.eyJ1IjoibmVvYzIwMjMiLCJhIjoiY2x1aTBubHAwMjYzOTJqcGc2cGFhMHU2ciJ9.tFU9_qFCY02qCvfiPMPDUg';

const MountainRanges = () => {
    const mapRef = useRef(null);
    const intervalId = useRef(null);
    const userInteracting = useRef(false);

    const [isPlaying, setIsPlaying] = useState(true);
    const [layerVisible, setLayerVisible] = useState(true);

    // Refs for controls so we can update their icons on state change
    const playPauseButtonRef = useRef(null);
    const layerButtonRef = useRef(null);

    useEffect(() => {
        const map = new mapboxgl.Map({
            container: 'map',
            style: 'mapbox://styles/mapbox/satellite-streets-v11',
            zoom: 2.5,
            center: [69.3451, 30.3753],
            projection: 'mercator'
        });

        mapRef.current = map;

        // Add Mapbox controls
        map.addControl(new mapboxgl.NavigationControl(), 'top-right');

        map.on('load', () => {
            map.addSource('seasurfacecurrent', {
                'type': 'raster',
                'tiles': [
                    'http://172.18.1.84:8080/geoserver/global_snow_cover_dynamics/wms?service=WMS&version=1.1.0&request=GetMap&layers=global_snow_cover_dynamics%3AMountainRanges&bbox={bbox-epsg-3857}&width=256&height=256&srs=EPSG%3A3857&styles=&format=image/png&transparent=true'
                ],
                'tileSize': 512
            });

            map.addLayer({
                'id': 'seasurfacecurrent',
                'type': 'raster',
                'source': 'seasurfacecurrent',
                'paint': {
                    'raster-opacity': 0.7,
                    'raster-brightness-max': 0.9,
                    'raster-brightness-min': 0.7,
                    'raster-contrast': 0.5,
                    'raster-saturation': 0,
                },
            });
            map.setLayoutProperty('seasurfacecurrent', 'visibility', layerVisible ? 'visible' : 'none');

            // Play/Pause Button
            const playPauseButton = document.createElement('button');
            playPauseButton.className = 'mapboxgl-ctrl-icon mapboxgl-ctrl-play-pause';
            playPauseButton.type = 'button';
            playPauseButton.innerHTML = ReactDOMServer.renderToString(isPlaying ? <FaPause /> : <FaPlay />);
            playPauseButton.onclick = () => {
                setIsPlaying(prev => {
                    if (prev) {
                        // Was playing, now paused
                        userInteracting.current = true;
                    } else {
                        // Was paused, now playing
                        userInteracting.current = false;
                    }
                    return !prev;
                });
            };
            playPauseButtonRef.current = playPauseButton;

            const playPauseControl = document.createElement('div');
            playPauseControl.className = 'mapboxgl-ctrl mapboxgl-ctrl-group';
            playPauseControl.appendChild(playPauseButton);

            map.addControl({
                onAdd: () => playPauseControl,
                onRemove: () => playPauseControl.parentNode.removeChild(playPauseControl)
            }, 'top-right');

            // Layer Visibility Button
            const layerButton = document.createElement('button');
            layerButton.className = 'mapboxgl-ctrl-icon mapboxgl-ctrl-layer-toggle';
            layerButton.type = 'button';
            layerButton.innerHTML = ReactDOMServer.renderToString(layerVisible ? <FaEye /> : <FaEyeSlash />);
            layerButton.onclick = () => {
                setLayerVisible(prev => {
                    const newVisibility = !prev;
                    map.setLayoutProperty('seasurfacecurrent', 'visibility', newVisibility ? 'visible' : 'none');
                    return newVisibility;
                });
            };
            layerButtonRef.current = layerButton;

            const layerControl = document.createElement('div');
            layerControl.className = 'mapboxgl-ctrl mapboxgl-ctrl-group';
            layerControl.appendChild(layerButton);

            map.addControl({
                onAdd: () => layerControl,
                onRemove: () => layerControl.parentNode.removeChild(layerControl)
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
        // eslint-disable-next-line
    }, []);

    // Keep layer visibility in sync if state changes
    useEffect(() => {
        if (mapRef.current && mapRef.current.getLayer('seasurfacecurrent')) {
            mapRef.current.setLayoutProperty('seasurfacecurrent', 'visibility', layerVisible ? 'visible' : 'none');
        }
    }, [layerVisible]);
    // Keep play/pause icon in sync if state changes
    useEffect(() => {
        if (playPauseButtonRef.current) {
            playPauseButtonRef.current.innerHTML = ReactDOMServer.renderToString(isPlaying ? <FaPause /> : <FaPlay />);
        }
    }, [isPlaying]);

    // Keep layer button icon in sync if state changes
    useEffect(() => {
        if (layerButtonRef.current) {
            layerButtonRef.current.innerHTML = ReactDOMServer.renderToString(layerVisible ? <FaEye /> : <FaEyeSlash />);
        }
    }, [layerVisible]);

    return (
        <>
            <Container fluid>
                <Row>
                    <Col md={12} className='px-3'>
                        <div id="map" className='mt-3 pt-3 i-border position-relative' style={{
                            width: '100%',
                            height: '88.5vh',
                            borderRadius: '10px'
                        }}>
                            <div className="position-absolute top-0 start-50 translate-middle-x mt-1"
                                style={{
                                    zIndex: 1000,
                                    pointerEvents: 'none'
                                }}>
                                <h5 className='mt-0 text-center mx-3 px-3 title'>Mountain Ranges</h5>
                            </div>
                            <div className="position-absolute bottom-0 start-50 translate-middle-x mb-1"
                                style={{
                                    zIndex: 1000,
                                    border: '3px solid #000',
                                    borderRadius: '5px',
                                    pointerEvents: 'none'
                                }}>
                                {/* <Image src={image} alt='Sea Surface Temp' width={300}  /> */}
                            </div>
                        </div>
                    </Col>
                </Row>
            </Container>
        </>
    )
}

export default MountainRanges