import React, { useEffect, useRef } from "react"; 
import styles from './styles/Input.module.css';

interface InputProps {
    label: string;
    value: string;
    type?: string;
    options?: string[];
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
    handleKeyDown?: (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
    placeholder?: string;
    style?: React.CSSProperties;
    children?: React.ReactNode;
    disabled?: boolean;
    multiline?: boolean;
}

export default function CustomInput({ label, value, type = "text", options, onChange, placeholder, handleKeyDown, style, children, disabled, multiline = false }: InputProps) {
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const adjustHeight = () => {
        const textarea = textareaRef.current;
        if (textarea) {
            textarea.style.height = 'auto';
            textarea.style.height = `${textarea.scrollHeight}px`; 
        }
    };
    useEffect(() => {
        if (multiline) {
            adjustHeight();
        }
    }, [value, multiline]);
    return (
        <div
            style={style ? {...style} : {}}
            className={styles.container}
        >
            {label && <label className={styles.text}>
                {label}
            </label>}
            
            {type === 'select' ? (
                <select className={styles.input} value={value} onChange={onChange}>
                    <option value="">-- Select an option --</option>
                    {options?.map(option => (
                        <option value={option}>{option}</option>
                    ))}
                </select>
            ) : multiline ? (
                <textarea
                    ref={textareaRef} 
                    className={`${styles.input} ${styles.textarea}`}
                    disabled={disabled}
                    value={value} 
                    onChange={(e) => {
                        onChange(e);
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder={placeholder}
                    rows={1}
                />) : (
                <input
                    className={styles.input}
                    type={type}
                    disabled={disabled}
                    value={value} 
                    onChange={onChange}
                    onKeyDown={handleKeyDown}
                    placeholder={placeholder} 
                />
            )}
            {children}
        </div>
    );
}
