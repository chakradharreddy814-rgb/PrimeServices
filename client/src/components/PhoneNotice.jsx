import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

function PhoneNotice() {
    const [missing, setMissing] = useState(false);

    useEffect(() => {
        api.get('/auth/account')
            .then((res) => setMissing(!res.data.user.phone))
            .catch(() => { });
    }, []);

    if (!missing) return null;

    return (
        <p className="alert alert-info">
            Add your phone number so the other person can reach you after a request is accepted. <Link to="/account">Add phone number</Link>
        </p>
    );
}

export default PhoneNotice;