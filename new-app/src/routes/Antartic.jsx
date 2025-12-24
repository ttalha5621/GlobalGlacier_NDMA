import React from 'react';
import { Col, Container, Row } from 'react-bootstrap'
import video1 from '../assets/Video_Data/Antarctic/1.mp4';
import video2 from '../assets/Video_Data/Antarctic/2.mp4';
import video3 from '../assets/Video_Data/Antarctic/3.mp4';

const Antartic = () => {
    return (
<>
            <Container fluid>
                <Row>
                    <Col md={7} className='px-3'>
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
                                <source src={video1} type="video/mp4" />
                                Your browser does not support the video tag.
                            </video>
                        </div>
                    </Col>
                    <Col md={5} className='px-3'>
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
                                        <source src={video2} type="video/mp4" />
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
                                        <source src={video3} type="video/mp4" />
                                        Your browser does not support the video tag.
                                    </video>
                                </div>
                            </Col>
                        </Row>
                    </Col>
                </Row>
            </Container>
        </>    )
}

export default Antartic