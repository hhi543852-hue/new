
import { initializeApp } from
    "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";

import {
    getFirestore,
    collection,
    getDocs,
    query,
    orderBy,
    doc,
    updateDoc,
    deleteDoc
} from
    "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

import {
    getAuth,
    signInWithEmailAndPassword,
    onAuthStateChanged,
    signOut
} from
    "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";


/* FIREBASE CONFIG */

const firebaseConfig = {
    apiKey: "AIzaSyDpEBzgC47qC2qh0yqaQJCWTStzQYRs5I",
    authDomain: "friends-pet-shop.firebaseapp.com",
    projectId: "friends-pet-shop",
    storageBucket: "friends-pet-shop.firebasestorage.app",
    messagingSenderId: "541074160968",
    appId: "1:541074160968:web:52a272aba1d95d7022877d"
};


/* INITIALIZE FIREBASE */

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);


/* HTML ELEMENTS */

const ordersList = document.getElementById("ordersList");
const loginBtn = document.getElementById("loginBtn");
const loginMessage = document.getElementById("loginMessage");

const loginBox = document.querySelector(".login-box");
const statsContainer = document.querySelector(".stats-container");

const searchOrders = document.getElementById("searchOrders");
const statusFilter = document.getElementById("statusFilter");
const logoutBtn = document.getElementById("logoutBtn");

const exportBtn = document.getElementById("exportBtn");

const orderModal = document.getElementById("orderModal");
const modalDetails = document.getElementById("modalDetails");
const closeModal = document.getElementById("closeModal");


/* HIDE ADMIN CONTENT INITIALLY */

statsContainer.style.display = "none";
exportBtn.style.display = "none";


/* DASHBOARD COUNTERS */

function updateStats(snapshot) {

    let total = snapshot.size;
    let pending = 0;
    let confirmed = 0;
    let shipped = 0;
    let delivered = 0;

    snapshot.forEach((orderDoc) => {

        const order = orderDoc.data();

        if (order.status === "Pending") pending++;
        if (order.status === "Confirmed") confirmed++;
        if (order.status === "Shipped") shipped++;
        if (order.status === "Delivered") delivered++;

    });

    document.getElementById("totalOrders").textContent = total;
    document.getElementById("pendingOrders").textContent = pending;
    document.getElementById("confirmedOrders").textContent = confirmed;
    document.getElementById("shippedOrders").textContent = shipped;
    document.getElementById("deliveredOrders").textContent = delivered;

}


/* SEARCH + FILTER */

function filterOrders() {

    const searchValue =
        searchOrders.value.toLowerCase().trim();

    const selectedStatus = statusFilter.value;

    const orderCards =
        document.querySelectorAll(".order-card");

    orderCards.forEach((card) => {

        const customerDetails =
            card.textContent.toLowerCase();

        const statusSelect =
            card.querySelector(".order-status");

        const matchesSearch =
            customerDetails.includes(searchValue);

        const matchesStatus =
            selectedStatus === "All" ||
            statusSelect.value === selectedStatus;

        card.style.display =
            matchesSearch && matchesStatus
                ? "block"
                : "none";

    });

}


/* LOAD CUSTOMER ORDERS */

async function loadOrders() {

    ordersList.textContent = "Loading Orders...";

    try {

        const ordersQuery = query(
            collection(db, "orders"),
            orderBy("createdAt", "desc")
        );

        const snapshot = await getDocs(ordersQuery);

        updateStats(snapshot);

        ordersList.replaceChildren();

        if (snapshot.empty) {

            ordersList.textContent = "No Orders Found";
            return;

        }

        snapshot.forEach((orderDoc) => {

            const order = orderDoc.data();

            const card = document.createElement("div");
            card.className = "order-card";


            /* PRODUCT TITLE */

            const title = document.createElement("h3");

            title.textContent =
                order.productName || "Product";

            card.appendChild(title);


            /* CUSTOMER DETAILS */

            const details = [
                `Customer: ${order.fullName || ""}`,
                `Mobile: ${order.mobile || ""}`,
                `Product Price: ${order.productPrice || ""}`,
                `Email: ${order.email || ""}`,
                `Address: ${order.address || ""}`,
                `City: ${order.city || ""}`,
                `Pincode: ${order.pinCode || ""}`,
                `Payment: ${order.paymentMethod || ""}`
            ];

            details.forEach((detail) => {

                const p = document.createElement("p");
                p.textContent = detail;

                card.appendChild(p);

            });


            /* ORDER STATUS */

            const status = document.createElement("select");

            status.className = "order-status";

            [
                "Pending",
                "Confirmed",
                "Shipped",
                "Delivered",
                "Cancelled"
            ].forEach((value) => {

                const option = document.createElement("option");

                option.value = value;
                option.textContent = value;

                status.appendChild(option);

            });

            status.value = order.status || "Pending";

            status.addEventListener("change", async () => {

                const newStatus = status.value;

                status.disabled = true;

                try {

                    await updateDoc(
                        doc(db, "orders", orderDoc.id),
                        { status: newStatus }
                    );

                    alert("Order Status Updated!");

                    await loadOrders();

                } catch (error) {

                    console.error(error);

                    alert("Update Failed: " + error.message);

                    status.disabled = false;

                }

            });


            /* VIEW ORDER DETAILS BUTTON */

            const viewBtn = document.createElement("button");

            viewBtn.textContent = "👁️ View Details";
            viewBtn.className = "view-btn";

            viewBtn.addEventListener("click", () => {

                modalDetails.replaceChildren();

                const fullDetails = [
                    ["Product", order.productName],
                    ["Customer", order.fullName],
                    ["Mobile", order.mobile],
                    ["Price", order.productPrice],
                    ["Email", order.email],
                    ["Address", order.address],
                    ["City", order.city],
                    ["Pincode", order.pinCode],
                    ["Payment", order.paymentMethod],
                    ["Status", status.value]
                ];

                fullDetails.forEach(([label, value]) => {

                    const p = document.createElement("p");

                    p.textContent = `${label}: ${value || ""}`;

                    modalDetails.appendChild(p);

                });

                orderModal.style.display = "flex";

            });


            /* DELETE ORDER BUTTON */

            const deleteBtn = document.createElement("button");

            deleteBtn.textContent = "🗑️ Delete Order";
            deleteBtn.className = "delete-btn";

            deleteBtn.addEventListener("click", async () => {

                const confirmDelete = confirm(
                    "Are you sure you want to delete this order?"
                );

                if (!confirmDelete) return;

                deleteBtn.disabled = true;

                try {

                    await deleteDoc(
                        doc(db, "orders", orderDoc.id)
                    );

                    alert("Order Deleted Successfully!");

                    await loadOrders();

                } catch (error) {

                    console.error(error);

                    alert("Delete Failed: " + error.message);

                    deleteBtn.disabled = false;

                }

            });


            /* ADD BUTTONS TO CARD */

            card.appendChild(status);
            card.appendChild(viewBtn);
            card.appendChild(deleteBtn);

            ordersList.appendChild(card);

        });

        filterOrders();

    } catch (error) {

        console.error(error);

        ordersList.textContent =
            "Error: " + error.message;

    }

}


/* SEARCH EVENTS */

searchOrders.addEventListener("input", filterOrders);

statusFilter.addEventListener("change", filterOrders);


/* ADMIN LOGIN */

loginBtn.addEventListener("click", async () => {

    const email =
        document.getElementById("adminEmail").value.trim();

    const password =
        document.getElementById("adminPassword").value;

    if (!email || !password) {

        loginMessage.textContent =
            "Please Enter Email and Password";

        return;

    }

    loginMessage.textContent = "Logging in...";

    try {

        await signInWithEmailAndPassword(
            auth,
            email,
            password
        );

    } catch (error) {

        console.error(error);

        loginMessage.textContent =
            "Login Failed: " + error.message;

    }

});


/* ADMIN AUTHENTICATION */

onAuthStateChanged(auth, (user) => {

    if (
        user &&
        user.uid === "UsTThpv6ioS7BF84uBKo9oJPpd22"
    ) {

        loginBox.style.display = "none";

        statsContainer.style.display = "grid";

        logoutBtn.style.display = "inline-block";
        exportBtn.style.display = "inline-block";

        loginMessage.textContent = "Login Successful!";

        loadOrders();

    } else {

        loginBox.style.display = "block";

        statsContainer.style.display = "none";

        logoutBtn.style.display = "none";
        exportBtn.style.display = "none";

        loginMessage.textContent = "";

        ordersList.textContent = "Please Login as Admin";

    }

});


/* ADMIN LOGOUT */

logoutBtn.addEventListener("click", async () => {

    try {

        await signOut(auth);

    } catch (error) {

        console.error(error);

        alert("Logout Failed: " + error.message);

    }

});


/* EXPORT ORDERS TO CSV */

exportBtn.addEventListener("click", async () => {

    try {

        const ordersQuery = query(
            collection(db, "orders"),
            orderBy("createdAt", "desc")
        );

        const snapshot = await getDocs(ordersQuery);

        if (snapshot.empty) {

            alert("No Orders Available!");
            return;

        }

        const headers = [
            "Product",
            "Customer",
            "Mobile",
            "Price",
            "Email",
            "Address",
            "City",
            "Pincode",
            "Payment",
            "Status"
        ];

        const rows = snapshot.docs.map((orderDoc) => {

            const order = orderDoc.data();

            return [
                order.productName,
                order.fullName,
                order.mobile,
                order.productPrice,
                order.email,
                order.address,
                order.city,
                order.pinCode,
                order.paymentMethod,
                order.status
            ];

        });

        const csvContent = [
            headers,
            ...rows
        ].map(row =>
            row.map(value =>
                `"${String(value ?? "").replace(/"/g, '""')}"`
            ).join(",")
        ).join("\n");

        const blob = new Blob(
            ["\uFEFF" + csvContent],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = "Friends-Pet-Shop-Orders.csv";

        document.body.appendChild(link);

        link.click();

        link.remove();

        URL.revokeObjectURL(url);

        alert("Orders Downloaded Successfully!");

    } catch (error) {

        console.error(error);

        alert("Download Failed: " + error.message);

    }

});


/* CLOSE ORDER POPUP */

closeModal.addEventListener("click", () => {

    orderModal.style.display = "none";

});


/* CLOSE POPUP WHEN BACKGROUND IS CLICKED */

orderModal.addEventListener("click", (event) => {

    if (event.target === orderModal) {

        orderModal.style.display = "none";

    }

});
