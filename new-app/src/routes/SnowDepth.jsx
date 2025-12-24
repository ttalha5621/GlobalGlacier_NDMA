import React from 'react'
import { Col, Container, Row } from 'react-bootstrap'

const SnowDepth = () => {
    return (
        <Container fluid className="d-flex justify-content-center" style={{ height: '90vh', }}>
                <Row className="w-100 mt-3 ">
                    <Col md={12} className="d-flex justify-content-center p-0">
                        <div id="iframeContainer" style={{ width: '90%', height: '90vh' }}>
                            <iframe
                                src="https://soar.earth/maps/global-world-snow-cover-daily-16709?pos=0%2C3.9968028886505635e-14%2C2.5"
                                style={{ border: 0, width: '100%', height: '100%', borderRadius: '10px' }}
                                title="Sea Surface Temperature"
                            ></iframe>
                        </div>
                    </Col>
                </Row>
            </Container>
    )
}

export default SnowDepth