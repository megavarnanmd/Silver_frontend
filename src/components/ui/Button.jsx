import './Button.css';

const Button = ({ children, variant = 'primary', size = '', fullWidth = false, icon: Icon, onClick, disabled, type = 'button', className = '', ...props }) => {
    const classes = [
        'btn',
        `btn-${variant}`,
        size && `btn-${size}`,
        fullWidth && 'btn-full',
        className,
    ].filter(Boolean).join(' ');

    return (
        <button type={type} className={classes} onClick={onClick} disabled={disabled} {...props}>
            {Icon && <Icon size={size === 'sm' ? 14 : 16} />}
            {children}
        </button>
    );
};

export default Button;
