import {useState} from "react";
import styles from "./styles/Menu.module.css";
import { Link, useLocation } from "react-router-dom";
// import { useAuth } from "../providers/AuthProvider";

export default function CustomMenu({handleSidebar}: { handleSidebar?: () => void }){
    const[isOpen, setIsOpen] = useState(false);
    const[counter, setCounter] = useState(0);
    // const { handleLogout } = useAuth();
    const location = useLocation();

    const menuClass = isOpen ? `${styles.menu} ${styles.open}` : (!isOpen ? `${styles.menu} ${styles.close}` : styles.menu);

    return(
        <div className={styles.menuContainer}>
            {location.pathname === '/main-page' && <div 
                className={`${styles.sidebar} ${styles.sidebarButton}`}
            >
                {/* <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px"><path d="M200-120q-33 0-56.5-23.5T120-200v-560q0-33 23.5-56.5T200-840h560q33 0 56.5 23.5T840-760v560q0 33-23.5 56.5T760-120H200Zm120-80v-560H200v560h120Zm80 0h360v-560H400v560Zm-80 0H200h120Z"/></svg> */}
            </div>}
            <div className={menuClass} onClick={handleSidebar}>
                <div className={styles.menuComponent}></div>
                <div className={styles.menuComponent}></div>
                <div className={styles.menuComponent}></div>
            </div>
                {isOpen && (
                    <>
                    </>
                )}
        </div>
    );
}   
