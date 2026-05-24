import styles from './styles/TopBar.module.css'; 
import CustomMenu from './Menu';
// import CustomProfile from './Profile';
import { useNavigate } from 'react-router-dom';
import logo from '../assets/logo.png';

export default function CustomTopBar({handleSidebar, reset}: { handleSidebar?: () => void, reset: () => void }) {
    const navigate = useNavigate();

    function handleClick(){
        navigate('/');
        reset();
    }
    return(
        <>
            <div className={styles.topBar}>
                <div>
                    <CustomMenu
                        handleSidebar={handleSidebar}
                    />
                </div>
                <h1 className={styles.title} onClick={handleClick}>HANDS</h1>
                <div className={styles.logoContainer}>
                    <a href="https://www.hwt.ch/" target="_blank" rel="noopener noreferrer">
                        <img 
                            src={logo} 
                            alt="Logo da Empresa" 
                            style={{ cursor: 'pointer' }}
                        />
                    </a>
                </div>

            </div>
        </>
    );

}