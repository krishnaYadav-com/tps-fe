
let accessToken = null;

const authStore = {
    getAccessToken() {
        return accessToken;
    },

    setAccessToken(token) {
        accessToken = token || null;
    },

    clearAccessToken() {
        accessToken = null;
    },

    hasAccessToken() {
        return Boolean(accessToken);
    }
};

export default authStore;
