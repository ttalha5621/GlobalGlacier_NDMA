import React from 'react'
import { Col, Container, Row } from 'react-bootstrap'
import SeaDepth from './HomeRoutes/SeaDepth'
import SeaIceConcentration from './HomeRoutes/SeaIceConcentration'
import SnowWaterEquivalent from './HomeRoutes/SnowWaterEquivalent'

const Home = () => {
    return (
        <>
            <div className="d-flex justify-content-center align-items-center" style={{ height: '95vh' }}>
                <Container fluid>
                    <Row className='px-2 '>
                        <Col md={4} className=''>
                            <SeaDepth />
                            <h5 className='mt-1 text-center title'>Sea Depth</h5>
                        </Col>
                        <Col md={4} className=''>
                            <SeaIceConcentration />
                            <h5 className='mt-1 text-center title'>Sea Ice Concentration</h5>
                        </Col>
                        <Col md={4} className=''>
                            <SnowWaterEquivalent />
                            <h5 className='mt-1 text-center title'>Snow Water Equivalent</h5>
                        </Col>
                    </Row>
                </Container>
            </div>
        </>
    )
}

export default Home