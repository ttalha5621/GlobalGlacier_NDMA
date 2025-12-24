import React from 'react'
import { Col, Container, Image, Row } from 'react-bootstrap'
import video from '../assets/Video_Data/Projections/Flood_Int.mp4'
import image from '../assets/Video_Data/Projections/side_video.gif'

const Projection = () => {
    return (
        <>
            <Container fluid>
                <Row>
                    <Col md={8}>
                        <div className='i-border mt-3' style={{
                            width: '100%',
                            height: '88.5vh',
                            borderRadius: '10px'
                        }}>
                            <video
                                style={{ width: '100%', height: '100%', objectFit: 'fill', borderRadius: '10px' }}
                                autoPlay
                                muted
                                loop
                                controls
                            >
                                <source src={video} type="video/mp4" />
                                Your browser does not support the video tag.
                            </video>
                        </div>
                    </Col>
                    <Col md={4}>
                    <div className='i-border mt-3' style={{
                            width: '100%',
                            height: '88.5vh',
                            borderRadius: '10px'
                        }}>
                            <Image src={image} alt='Flood Intrusion' style={{ width: '100%', height: '100%', objectFit: 'fill', borderRadius: '10px' }} />
                        </div>
                    </Col>
                </Row>
            </Container>
        </>
    )
}

export default Projection