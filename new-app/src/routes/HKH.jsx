import React, { useEffect, useRef, useState, Suspense } from 'react';
import { FaPause, FaPlay } from 'react-icons/fa';
import ReactDOMServer from 'react-dom/server';
import { Col, Row } from 'react-bootstrap';
import video1 from '../assets/Video_Data/Video_for_HKH.mp4';
import video2 from '../assets/Video_Data/HKH basin.mp4';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import mapboxAccessToken from '../config/mapbox';

mapboxgl.accessToken = mapboxAccessToken;

const LAYERS = [
    {
        name: 'Glaciers',
        tiles: 'http://172.18.1.70:8080/geoserver/global_snow_cover_dynamics/wms',
        params: {
            opacity: 1,
            layers: 'global_snow_cover_dynamics:glaciers',
            bbox: [67.625389, 27.060253, 103.887955, 39.289845],
            format: 'image/png',
        },
        color: 'blue',
        opacity: 0.8
    },
    {
        name: 'Rivers',
        tiles: 'http://172.18.1.70:8080/geoserver/global_snow_cover_dynamics/wms',
        params: {
            layers: 'global_snow_cover_dynamics:rivers',
            bbox: [-164.887436, -36.969445, 160.763596, 71.392490],
            format: 'image/png'
        },
        color: 'cyan',
        opacity: 1
    },
    {
        name: 'Basins',
        tiles: 'http://172.18.1.70:8080/geoserver/global_snow_cover_dynamics/wms',
        params: {
            layers: 'global_snow_cover_dynamics:basins',
            bbox: [57.727623, 9.239246, 119.992851, 49.111881],
            format: 'image/png'
        },
        color: 'green',
        opacity: 0.6
    },
    {
        name: 'HKH',
        tiles: 'http://172.18.1.70:8080/geoserver/global_snow_cover_dynamics/wms',
        params: {
            layers: 'global_snow_cover_dynamics:hkh',
            bbox: [60.853882, 15.957886, 105.044678, 39.318726],
            format: 'image/png'
        },
        color: 'yellow',
        opacity: 0.6
    },
    {
        name: 'Himalaya',
        tiles: 'http://172.18.1.70:8080/geoserver/global_snow_cover_dynamics/wms',
        params: {
            layers: 'global_snow_cover_dynamics:Himalaya',
            bbox: [60.853882, 15.957886, 105.044678, 39.318726],
            format: 'image/png'
        },
        color: 'blue',
        opacity: 0.6
    },
    {
        name: 'HinduKush',
        tiles: 'http://172.18.1.70:8080/geoserver/global_snow_cover_dynamics/wms',
        params: {
            layers: 'global_snow_cover_dynamics:HinduKush',
            bbox: [60.853882, 15.957886, 105.044678, 39.318726],
            format: 'image/png'
        },
        color: 'violet',
        opacity: 0.6
    },
    {
        name: 'Karakoram',
        tiles: 'http://172.18.1.70:8080/geoserver/global_snow_cover_dynamics/wms',
        params: {
            layers: 'global_snow_cover_dynamics:Karakoram',
            bbox: [60.853882, 15.957886, 105.044678, 39.318726],
            format: 'image/png'
        },
        color: 'green',
        opacity: 0.6
    },
    {
        name: 'GLOF',
        tiles: 'http://172.18.1.70:8080/geoserver/global_snow_cover_dynamics/wms',
        params: {
            layers: 'global_snow_cover_dynamics:GLOF',
            bbox: [60.853882, 15.957886, 105.044678, 39.318726],
            format: 'image/png'
        },
        color: 'red',
        opacity: 0.6
    },
    {
        name: '2016',
        tiles: 'http://172.18.1.70:8080/geoserver/global_snow_cover_dynamics/wms',
        params: {
            layers: 'global_snow_cover_dynamics:2015',
            bbox: [60.853882, 15.957886, 105.044678, 39.318726],
            format: 'image/png'
        },
        color: '#9e0142',
        opacity: 0.8
    },
    {
        name: '2017',
        tiles: 'http://172.18.1.70:8080/geoserver/global_snow_cover_dynamics/wms',
        params: {
            layers: 'global_snow_cover_dynamics:2016',
            bbox: [60.853882, 15.957886, 105.044678, 39.318726],
            format: 'image/png'
        },
        color: '#d53e4f',
        opacity: 0.8
    },
    {
        name: '2018',
        tiles: 'http://172.18.1.70:8080/geoserver/global_snow_cover_dynamics/wms',
        params: {
            layers: 'global_snow_cover_dynamics:2017',
            bbox: [60.853882, 15.957886, 105.044678, 39.318726],
            format: 'image/png'
        },
        color: '#f46d43',
        opacity: 0.8
    },
    {
        name: '2019',
        tiles: 'http://172.18.1.70:8080/geoserver/global_snow_cover_dynamics/wms',
        params: {
            layers: 'global_snow_cover_dynamics:2018',
            bbox: [60.853882, 15.957886, 105.044678, 39.318726],
            format: 'image/png'
        },
        color: '#fdae61',
        opacity: 0.8
    },
    {
        name: '2020',
        tiles: 'http://172.18.1.70:8080/geoserver/global_snow_cover_dynamics/wms',
        params: {
            layers: 'global_snow_cover_dynamics:2019',
            bbox: [60.853882, 15.957886, 105.044678, 39.318726],
            format: 'image/png'
        },
        color: '#fee08b',
        opacity: 0.8
    },
    {
        name: '2021',
        tiles: 'http://172.18.1.70:8080/geoserver/global_snow_cover_dynamics/wms',
        params: {
            layers: 'global_snow_cover_dynamics:2020',
            bbox: [60.853882, 15.957886, 105.044678, 39.318726],
            format: 'image/png'
        },
        color: '#e6f598',
        opacity: 0.8
    },
    {
        name: '2022',
        tiles: 'http://172.18.1.70:8080/geoserver/global_snow_cover_dynamics/wms',
        params: {
            layers: 'global_snow_cover_dynamics:2021',
            bbox: [60.853882, 15.957886, 105.044678, 39.318726],
            format: 'image/png'
        },
        color: '#abdda4',
        opacity: 0.8
    },
    {
        name: '2023',
        tiles: 'http://172.18.1.70:8080/geoserver/global_snow_cover_dynamics/wms',
        params: {
            layers: 'global_snow_cover_dynamics:2022',
            bbox: [60.853882, 15.957886, 105.044678, 39.318726],
            format: 'image/png'
        },
        color: '#66c2a5',
        opacity: 0.8
    },
    {
        name: '2024',
        tiles: 'http://172.18.1.70:8080/geoserver/global_snow_cover_dynamics/wms',
        params: {
            layers: 'global_snow_cover_dynamics:2023',
            bbox: [60.853882, 15.957886, 105.044678, 39.318726],
            format: 'image/png'
        },
        color: '#3288bd',
        opacity: 0.8
    },
    {
        name: '2025',
        tiles: 'http://172.18.1.70:8080/geoserver/global_snow_cover_dynamics/wms',
        params: {
            layers: 'global_snow_cover_dynamics:2024',
            bbox: [60.853882, 15.957886, 105.044678, 39.318726],
            format: 'image/png'
        },
        color: '#5e4fa2',
        opacity: 0.8
    },
    {
        name: '2026',
        tiles: 'http://172.18.1.70:8080/geoserver/global_snow_cover_dynamics/wms',
        params: {
            layers: 'global_snow_cover_dynamics:2025',
            bbox: [60.853882, 15.957886, 105.044678, 39.318726],
            format: 'image/png'
        },
        color: '#d53e4f',
        opacity: 0.8
    }
];

const HKH = React.memo(() => {
    const mapContainerRef = useRef(null);
    const mapRef = useRef(null);
    const intervalId = useRef(null);
    const userInteracting = useRef(false);
    const isPlayingRef = useRef(true);
    const playPauseButtonRef = useRef(null);
    const [isPlaying, setIsPlaying] = useState(true);
    const [activeLayers, setActiveLayers] = useState([]);

    useEffect(() => {
        if (!mapContainerRef.current || mapRef.current) return;

        const map = new mapboxgl.Map({
            container: mapContainerRef.current,
            style: 'mapbox://styles/mapbox/satellite-streets-v11',
            zoom: 2.5,
            center: [69.3451, 30.3753],
            projection: 'mercator',
        });

        mapRef.current = map;

        map.addControl(
            new mapboxgl.NavigationControl({
                showCompass: true,
                showZoom: true,
                visualizePitch: true,
            }),
            'top-right'
        );

        map.on('load', () => {
            const playPauseButton = document.createElement('button');
            playPauseButton.className = 'mapboxgl-ctrl-icon mapboxgl-ctrl-play-pause';
            playPauseButton.type = 'button';
            playPauseButton.title = isPlayingRef.current ? 'Pause map animation' : 'Play map animation';
            playPauseButton.setAttribute('aria-label', playPauseButton.title);
            playPauseButton.innerHTML = ReactDOMServer.renderToString(isPlayingRef.current ? <FaPause /> : <FaPlay />);
            playPauseButton.onclick = () => {
                setIsPlaying(prev => {
                    const next = !prev;
                    isPlayingRef.current = next;
                    userInteracting.current = !next;
                    return next;
                });
            };
            playPauseButtonRef.current = playPauseButton;

            const playPauseControl = document.createElement('div');
            playPauseControl.className = 'mapboxgl-ctrl mapboxgl-ctrl-group';
            playPauseControl.appendChild(playPauseButton);

            map.addControl({
                onAdd: () => playPauseControl,
                onRemove: () => {
                    if (playPauseControl.parentNode) {
                        playPauseControl.parentNode.removeChild(playPauseControl);
                    }
                }
            }, 'top-right');
        });

        const secondsPerRevolution = 120;
        const maxSpinZoom = 10;
        const slowSpinZoom = 1;

        const spinGlobe = () => {
            const zoom = map.getZoom();
            if (isPlayingRef.current && !userInteracting.current && zoom < maxSpinZoom) {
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
            userInteracting.current = true;
        };

        const handleMouseUp = () => {
            userInteracting.current = false;
            spinGlobe();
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
            mapRef.current = null;
            playPauseButtonRef.current = null;
        };
    }, []);

    useEffect(() => {
        isPlayingRef.current = isPlaying;
        if (playPauseButtonRef.current) {
            const title = isPlaying ? 'Pause map animation' : 'Play map animation';
            playPauseButtonRef.current.title = title;
            playPauseButtonRef.current.setAttribute('aria-label', title);
            playPauseButtonRef.current.innerHTML = ReactDOMServer.renderToString(isPlaying ? <FaPause /> : <FaPlay />);
        }
    }, [isPlaying]);

    // Toggle layer visibility
    const handleToggleLayer = (layer) => {
        const map = mapRef.current;
        if (!map) return;
        if (activeLayers.includes(layer.name)) {
            if (map.getLayer(layer.name)) map.removeLayer(layer.name);
            if (map.getSource(layer.name)) map.removeSource(layer.name);
            setActiveLayers(prev => prev.filter(l => l !== layer.name));
        } else {
            if (!map.getSource(layer.name)) {
                map.addSource(layer.name, {
                    type: 'raster',
                    tiles: [`${layer.tiles}?service=WMS&version=1.1.0&request=GetMap&layers=${layer.params.layers}&bbox={bbox-epsg-3857}&width=768&height=330&srs=EPSG:3857&styles=&format=${layer.params.format}&transparent=true`],
                    tileSize: 256
                });
            }
            if (!map.getLayer(layer.name)) {
                map.addLayer({
                    id: layer.name,
                    type: 'raster',
                    source: layer.name,
                    paint: {
                        'raster-opacity': layer.opacity,
                        'raster-color': layer.color,
                    }
                });
            }
            setActiveLayers(prev => [...prev, layer.name]);
        }
    };

    // Dropdown for layers with color box and checkbox
    const LayerDropdown = () => (
        <div style={{
            position: 'absolute',
            top: 25,
            left: 25,
            zIndex: 2,
            background: 'rgba(255,255,255,0.97)',
            borderRadius: 8,
            padding: 10,
            boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
        }}>
            <strong>Layers</strong>
            <div>
                {LAYERS.map(layer => (
                    <label
                        key={layer.name}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            marginBottom: 6,
                            cursor: 'pointer',
                            fontWeight: activeLayers.includes(layer.name) ? 'bold' : 'normal'
                        }}
                    >
                        <input
                            type="checkbox"
                            checked={activeLayers.includes(layer.name)}
                            onChange={() => handleToggleLayer(layer)}
                            style={{ marginRight: 8 }}
                        />
                        <span style={{
                            display: 'inline-block',
                            width: 18,
                            height: 18,
                            background: layer.color,
                            borderRadius: 4,
                            marginRight: 8,
                            border: '1px solid #ccc'
                        }} />
                        <span>{layer.name}</span>
                    </label>
                ))}
            </div>
        </div>
    );

    return (
        <Suspense fallback={<div>Loading...</div>}>
            <Row className='px-2'>
                <Col md={8} className='px-3' style={{ position: 'relative' }}>
                    <div ref={mapContainerRef} id="map" className='mt-3 pt-3 i-border position-relative' style={{
                        width: '100%',
                        height: '88.5vh',
                        borderRadius: '10px'
                    }}>
                    </div>
                    <LayerDropdown />
                </Col>
                <Col md={4} className='px-3'>
                    <Row>
                        <Col md={12} className='px-3'>
                            <div className='i-border mt-3' style={{
                                width: '100%',
                                height: '43vh',
                                borderRadius: '10px'
                            }}>
                                <video
                                    style={{ width: '100%', height: '100%', objectFit: 'fill', borderRadius: '10px' }}
                                    autoPlay
                                    muted
                                    loop
                                    controls
                                >
                                    <source src={video1} type="video/mp4" />
                                    Your browser does not support the video tag.
                                </video>
                            </div>
                        </Col>
                        <Col md={12} className='px-3'>
                            <div className='i-border mt-3' style={{
                                width: '100%',
                                height: '43vh',
                                borderRadius: '10px'
                            }}>
                                <video
                                    style={{ width: '100%', height: '100%', objectFit: 'fill', borderRadius: '10px' }}
                                    autoPlay
                                    muted
                                    loop
                                    controls
                                >
                                    <source src={video2} type="video/mp4" />
                                    Your browser does not support the video tag.
                                </video>
                            </div>
                        </Col>
                    </Row>
                </Col>
            </Row>
        </Suspense>
    );
});

export default HKH;
