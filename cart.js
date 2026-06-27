let cart = JSON.parse(localStorage.getItem("cartItems")) || [];

let cartItemsDiv = document.getElementById("cart-items");
let total = 0;

cart.forEach((item, index) => {

    total += item.price;

    cartItemsDiv.innerHTML += `
        <div class="product-card">
            <h3>${item.name}</h3>
            <p>Rs ${item.price}</p>
            <button onclick="removeItem(${index})">Remove</button>
        </div>
    `;
});

document.getElementById("total").innerText = "Total: Rs " + total;

document.getElementById("cart-count").innerText = cart.length;

function removeItem(index){

    cart.splice(index, 1);

    localStorage.setItem("cartItems", JSON.stringify(cart));
    localStorage.setItem("cartCount", cart.length);

    location.reload();
}