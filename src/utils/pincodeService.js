/**
 * Pincode Lookup Service
 * Uses the India Post Pincode API to look up district and state from a 6-digit pin code.
 * API: https://api.postalpincode.in/pincode/{pincode}
 */

const PINCODE_API_BASE = 'https://api.postalpincode.in/pincode';

/**
 * Looks up an Indian pin code and returns location data.
 * @param {string} pincode — 6-digit Indian pin code
 * @returns {Promise<{ district: string, state: string, postOffices: Array }>}
 */
export const lookupPincode = async (pincode) => {
    if (!pincode || pincode.length !== 6 || !/^\d{6}$/.test(pincode)) {
        throw new Error('Please enter a valid 6-digit PIN code');
    }

    const response = await fetch(`${PINCODE_API_BASE}/${pincode}`);

    if (!response.ok) {
        throw new Error('Unable to verify PIN code. Please try again.');
    }

    const data = await response.json();

    // API returns an array with one element
    const result = data[0];

    if (!result || result.Status !== 'Success' || !result.PostOffice || result.PostOffice.length === 0) {
        throw new Error('Invalid PIN code. No matching location found.');
    }

    const postOffices = result.PostOffice;
    // Use the first post office for district and state
    const { District, State } = postOffices[0];

    return {
        district: District,
        state: State,
        postOffices: postOffices.map(po => ({
            name: po.Name,
            type: po.BranchType,
            deliveryStatus: po.DeliveryStatus,
            division: po.Division,
            region: po.Region,
            block: po.Block,
            district: po.District,
            state: po.State,
            country: po.Country,
            pincode: po.Pincode,
        })),
    };
};
