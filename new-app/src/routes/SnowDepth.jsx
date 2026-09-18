import React, { useEffect, useRef } from 'react';
import { Col, Container, Row } from 'react-bootstrap';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import mapboxAccessToken from '../config/mapbox';

mapboxgl.accessToken = mapboxAccessToken;

const SOAR_LISTING_URL = 'https://soaratlas.com/maps/global-world-snow-cover-daily-16709?pos=34.08906131584996%2C33.57421875000001%2C3';
const SOAR_WMS_URL = 'https://wms.soar.earth/maps/16709';
const SOAR_WMS_LAYER = 'dss';
const SOAR_LEGEND_URL = 'https://short-preview.soar.earth/prod/wms/437/layers/117218/legend/Snow Cover2 copy.jpg';

const buildSoarWmsTileUrl = () => (
    `${SOAR_WMS_URL}?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0` +
    `&LAYERS=${SOAR_WMS_LAYER}&STYLES=&FORMAT=image/png&TRANSPARENT=true` +
    '&WIDTH=256&HEIGHT=256&CRS=EPSG:3857&BBOX={bbox-epsg-3857}'
);

const SnowDepth = () => {
    const mapContainerRef = useRef(null);
    const mapRef = useRef(null);
    const soarsLayerVisibleRef = useRef(true);

    useEffect(() => {
        if (!mapContainerRef.current || mapRef.current) return;


        const map = new mapboxgl.Map({
            container: mapContainerRef.current,
            style: 'mapbox://styles/mapbox/satellite-streets-v11',
            center: [33.57421875, 34.08906131584996],
            zoom: 3,
            projection: 'mercator',
        });

        mapRef.current = map;
        map.addControl(new mapboxgl.NavigationControl(), 'top-right');
        map.addControl(new mapboxgl.FullscreenControl(), 'top-right');

        map.on('load', () => {
            // Ensure we use distinct IDs for the raster source + layer.
            // (Mapbox layers and sources are separate namespaces, but this reduces confusion.)
            map.addSource('soar-snow-cover-source', {
                type: 'raster',
                tiles: [buildSoarWmsTileUrl()],
                tileSize: 256,
                attribution: 'World Snow Cover, Daily - European Union, SOAR Atlas',
            });

            map.addLayer({
                id: 'soar-snow-cover-layer',
                type: 'raster',
                source: 'soar-snow-cover-source',
                layout: {
                    visibility: 'visible',
                },
                paint: {
                    // More visible
                    'raster-opacity': 1,
                },
            });
        });

        return () => {
            map.remove();
            mapRef.current = null;
        };
    }, []);

    const toggleSoarLayer = () => {
        const map = mapRef.current;
        if (!map) return;

        const isVisible = soarsLayerVisibleRef.current;
        soarsLayerVisibleRef.current = !isVisible;

        // If map style reloaded, layer might be missing; guard.
        const layerId = 'soar-snow-cover-layer';
        if (!map.getLayer(layerId)) return;

        map.setLayoutProperty(layerId, 'visibility', isVisible ? 'none' : 'visible');
    };

    return (
        <Container fluid className="d-flex justify-content-center" style={{ height: '90vh' }}>
            <Row className="w-100 mt-3">
                <Col md={12} className="d-flex justify-content-center p-0">
                    <div
                        ref={mapContainerRef}
                        id="snow-depth-map"
                        className="i-border position-relative"
                        style={{ width: '90%', height: '90vh', borderRadius: '10px', overflow: 'hidden' }}
                    >
                        <div
                            className="position-absolute top-0 start-50 translate-middle-x mt-1"
                            style={{ zIndex: 2, pointerEvents: 'none' }}
                        >
                            <h5 className="mt-0 text-center mx-3 px-3 title">World Snow Cover, Daily</h5>
                        </div>
                        <button
                            type="button"
                            onClick={toggleSoarLayer}
                            className="position-absolute"
                            style={{
                                left: 10,
                                top: 70,
                                zIndex: 3,
                                width: 42,
                                height: 42,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                background: soarsLayerVisibleRef.current ? 'rgba(255,255,255,0.95)' : 'rgba(30,30,30,0.85)',
                                color: soarsLayerVisibleRef.current ? '#111' : '#fff',
                                border: '1px solid rgba(0,0,0,0.15)',
                                borderRadius: 12,
                                padding: 0,
                                cursor: 'pointer',
                                boxShadow: '0 6px 18px rgba(0,0,0,0.18)',
                                userSelect: 'none',
                            }}
                            aria-label="Toggle World Snow Cover layer"
                        >
                            <span style={{ fontSize: 18, lineHeight: 1 }}>
                                {/* show only one icon at a time */}
                                {soarsLayerVisibleRef.current ? '👁️' : '🚫'}
                            </span>
                        </button>



                        <a
                            href={SOAR_LISTING_URL}
                            target="_blank"
                            rel="noreferrer"
                            className="position-absolute"
                            style={{
                                right: 10,
                                bottom: 30,
                                zIndex: 2,
                                background: 'rgba(255,255,255,0.92)',
                                color: '#111',
                                borderRadius: 4,
                                padding: '6px 10px',
                                fontSize: 13,
                                textDecoration: 'none',
                            }}
                        >
                            View on SOAR
                        </a>
                        <img
                            src={SOAR_LEGEND_URL}
                            alt="Snow cover legend"
                            className="position-absolute"
                            style={{
                                left: 10,
                                bottom: 30,
                                zIndex: 2,
                                maxWidth: 180,
                                maxHeight: 260,
                                background: 'rgba(255,255,255,0.92)',
                                borderRadius: 4,
                                padding: 6,
                            }}
                        />
                    </div>
                </Col>
            </Row>
        </Container>
    );
};

export default SnowDepth;
