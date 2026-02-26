import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Layout, ConfigProvider, theme } from 'antd';
import { Navbar } from './components/Navbar';
import { CoinPage } from './pages/CoinPage';
import { KeywordPage } from './pages/KeywordPage';
import { BacktestPage } from './pages/BacktestPage';
import { MarketPage } from './pages/MarketPage';
import { LoginPage } from './pages/LoginPage';
import { PrivateRoute } from './components/PrivateRoute';
import { NewsPanel } from './components/NewsPanel';
import { OrdersPage } from './pages/OrdersPage';
import { ConfigPage } from './pages/ConfigPage';
import ScriptExecutor from './pages/ScriptExecutor';
import { DanmakuContainer } from './components/DanmakuContainer';
import { ResizableBox } from 'react-resizable';
import 'react-resizable/css/styles.css';
import { GlobalProvider } from './providers/GlobalProvider';

const { Content, Sider } = Layout;

export const App: React.FC = () => {
  const [collapsed, setCollapsed] = React.useState(true);
  const [isMobile, setIsMobile] = React.useState(window.innerWidth <= 768);
  const [showMobileMenu, setShowMobileMenu] = React.useState(false);
  const [showMobileNews, setShowMobileNews] = React.useState(false);

  React.useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <GlobalProvider>
      <ConfigProvider
        theme={{
          algorithm: theme.darkAlgorithm,
          token: {
            colorPrimary: '#D4AF37',
            colorBgContainer: '#141414',
            colorBgElevated: '#1f1f1f',
            colorBorder: '#303030',
            colorText: '#ffffff',
            colorTextSecondary: '#D4AF37',
          },
        }}
      >
        <Router>
          <DanmakuContainer />
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/*"
              element={
                <PrivateRoute>
                  <Layout style={{ 
                    minHeight: '100vh',
                    height: '100vh',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column'
                  }}>
                    <Layout style={{ 
                      flex: 1, 
                      overflow: 'hidden', 
                      position: 'relative',
                      flexDirection: isMobile ? 'column' : 'row' 
                    }}>
                      {isMobile && (
                        <div style={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          width: '100%',
                          height: '100%',
                          zIndex: showMobileNews ? 2 : 1,
                          background: '#000000',
                          transition: 'opacity 0.3s',
                          opacity: showMobileNews ? 1 : 0,
                          pointerEvents: showMobileNews ? 'auto' : 'none',
                        }}>
                          <NewsPanel />
                        </div>
                      )}
                      
                      {!isMobile && (
                        <Sider
                          collapsible
                          collapsed={collapsed}
                          onCollapse={(value) => setCollapsed(value)}
                          width={160}
                          collapsedWidth={50}
                          style={{
                            background: '#000000',
                            borderRight: '1px solid #303030'
                          }}
                          trigger={
                            <div
                              style={{
                                color: '#FFFFFF',
                                backgroundColor: '#D4AF37',
                                borderTop: '1px solid #303030'
                              }}
                            >
                              {collapsed ? '>' : '<'}
                            </div>
                          }
                        >
                          <div style={{ 
                            height: 32, 
                            margin: 16, 
                            textAlign: 'center',
                            overflow: 'hidden' 
                          }}>
                            <h1 style={{ 
                              margin: 0, 
                              fontSize: '16px', 
                              color: '#D4AF37',
                              whiteSpace: 'nowrap'
                            }}>
                              {collapsed ? 'CS' : 'CRYPTO STRATEGY'}
                            </h1>
                          </div>
                          <Navbar />
                        </Sider>
                      )}

                      <Layout style={{ 
                        position: 'relative', 
                        flex: 1, 
                        overscrollBehavior: 'contain',
                        opacity: isMobile && showMobileNews ? 0 : 1,
                        pointerEvents: isMobile && showMobileNews ? 'none' : 'auto',
                      }}>
                        <Content style={{ 
                          padding: '24px', 
                          height: isMobile ? 'calc(50vh - 30px)' : 'calc(100vh - 60px)',
                          background: '#141414',
                          display: 'flex',
                          flexDirection: 'column',
                          overflow: 'hidden',
                          position: 'relative',
                          overscrollBehavior: 'contain'
                        }}>
                          <div style={{ 
                            height: 'calc(100vh - 60px)',
                            flex: 1, 
                            overflow: 'auto',
                            position: 'relative',
                            zIndex: 1
                          }}>
                            <Routes>
                              <Route path="/coins" element={<CoinPage />} />
                              <Route path="/keywords" element={<KeywordPage />} />
                              <Route path="/backtest" element={<BacktestPage />} />
                              <Route path="/market" element={<MarketPage />} />
                              <Route path="/orders" element={<OrdersPage />} />
                              <Route path="/settings" element={<ConfigPage />} />
                              <Route path="/script" element={<ScriptExecutor />} />
                              <Route path="/" element={<Navigate to="/coins" replace />} />
                            </Routes>
                          </div>
                        </Content>
                      </Layout>

                      {!isMobile && (
                        <ResizableBox
                          width={750}
                          height={Infinity}
                          axis="x"
                          minConstraints={[500, Infinity]}
                          maxConstraints={[1000, Infinity]}
                          resizeHandles={['w']}
                          style={{
                            background: '#000000',
                            borderLeft: '1px solid #aaaaaa',
                            position: 'relative',
                            overflow: 'hidden',
                            zIndex: 100,
                            overscrollBehavior: 'contain'
                          }}
                          handle={<div style={{
                            position: 'absolute',
                            top: 0,
                            left: -5,
                            width: 10,
                            height: '100%',
                            cursor: 'col-resize',
                            zIndex: 101
                          }} />}
                        >
                          <NewsPanel />
                        </ResizableBox>
                      )}

                      {isMobile && (
                        <>
                          <div
                            onClick={() => setShowMobileNews(!showMobileNews)}
                            style={{
                              position: 'fixed',
                              bottom: 80,
                              right: 20,
                              width: 50,
                              height: 50,
                              borderRadius: '50%',
                              backgroundColor: '#D4AF37',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              zIndex: 1000,
                            }}
                          >
                            <span style={{ color: '#FFFFFF', fontSize: '24px' }}>
                              {showMobileNews ? '📊' : '📰'}
                            </span>
                          </div>

                          <div
                            onClick={() => setShowMobileMenu(!showMobileMenu)}
                            style={{
                              position: 'fixed',
                              bottom: 80,
                              right: 80,
                              width: 50,
                              height: 50,
                              borderRadius: '50%',
                              backgroundColor: '#D4AF37',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              zIndex: 1000,
                            }}
                          >
                            <span style={{ color: '#FFFFFF', fontSize: '24px' }}>
                              {showMobileMenu ? '✕' : '☰'}
                            </span>
                          </div>
                          
                          {showMobileMenu && (
                            <div style={{
                              position: 'fixed',
                              bottom: 140,
                              right: 20,
                              background: '#000000',
                              borderRadius: 8,
                              padding: '10px',
                              border: '1px solid #303030',
                              zIndex: 999,
                            }}>
                              <Navbar />
                            </div>
                          )}
                        </>
                      )}
                    </Layout>
                  </Layout>
                </PrivateRoute>
              }
            />
          </Routes>
        </Router>
      </ConfigProvider>
    </GlobalProvider>
  );
};