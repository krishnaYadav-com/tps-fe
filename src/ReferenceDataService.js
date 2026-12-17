
import api from "./services/api";


class ReferenceDataService {

    static referenceData = null;

    static pendingRequest = null;


    // ============================================================
    // GET REFERENCE DATA
    // ============================================================

    static getReferenceData = () => {

        /*
         * Return cached reference data if it is
         * already available.
         */

        if (this.referenceData) {

            return Promise.resolve(
                this.referenceData
            );

        }


        /*
         * If another component is already loading
         * reference data, reuse that request instead
         * of making another API call.
         */

        if (this.pendingRequest) {

            return this.pendingRequest;

        }


        const payload = {

            entities: [

                "STATES",

                "PAYMENT_TERMS",

                "FREIGHT",

                "DELIEVERY_MODE",

                "DELIVERY_PAYMENT_TERMS",

                "PO_DETAILS",

                "UNIT_OF_MEASURE"

            ]

        };


        /*
         * Use the shared API client.
         *
         * It automatically attaches the JWT token
         * through the request interceptor.
         */

        this.pendingRequest = api
            .post(
                "/reference/getReferenceData",
                payload
            )

            .then((response) => {

                console.log(
                    "Reference data loaded successfully:",
                    response.data
                );

                this.referenceData =
                    response.data || {};

                return this.referenceData;

            })

            .catch((error) => {

                console.error(
                    "Unable to load reference data:",
                    error
                );

                this.referenceData = null;

                throw error;

            })

            .finally(() => {

                this.pendingRequest = null;

            });


        return this.pendingRequest;

    };


    // ============================================================
    // CLEAR CACHE
    // ============================================================

    static clearCache = () => {

        this.referenceData = null;

        this.pendingRequest = null;

    };

}


export default ReferenceDataService;
