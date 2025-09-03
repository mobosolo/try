// Début du fichier app.js
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/service-worker.js")
      .then((reg) => {
        console.log("Service Worker enregistré avec succès:", reg);
      })
      .catch((err) => {
        console.log("Échec de l'enregistrement du Service Worker:", err);
      });
  });
}

// Reste de votre code app.js...
// ...
document.addEventListener("DOMContentLoaded", () => {
  // DOM Elements
  const balanceDisplay = document.getElementById("balance");
  const transactionForm = document.getElementById("transaction-form");
  const amountInput = document.getElementById("amount");
  const transactionsList = document.getElementById("transactions");
  const exportButton = document.getElementById("export-button");

  // Database constants
  const DB_NAME = "financeDB";
  const DB_VERSION = 1;
  const STORE_NAME = "transactions";
  let db;

  // Open and initialize the IndexedDB database
  function openDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        db = event.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, {
            keyPath: "id",
            autoIncrement: true,
          });
        }
      };

      request.onsuccess = (event) => {
        db = event.target.result;
        console.log("Database opened successfully");
        resolve(db);
      };

      request.onerror = (event) => {
        console.error("Error opening database:", event.target.error);
        reject(event.target.error);
      };
    });
  }

  // Add a new transaction
  function addTransaction(amount) {
    const transaction = db.transaction([STORE_NAME], "readwrite");
    const store = transaction.objectStore(STORE_NAME);

    const newAmount = parseFloat(amount) * 1000;

    const newTransaction = {
      amount: newAmount,
      date: new Date().toLocaleString(),
    };
    store.add(newTransaction);

    transaction.oncomplete = () => {
      console.log("Transaction added");
      fetchTransactions();
    };
    transaction.onerror = (event) => {
      console.error("Add error:", event.target.error);
    };
  }

  // Delete a transaction by its ID
  function deleteTransaction(id) {
    const transaction = db.transaction([STORE_NAME], "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    store.delete(id);
    transaction.oncomplete = () => {
      console.log(`Transaction with ID ${id} deleted`);
      fetchTransactions();
    };
    transaction.onerror = (event) => {
      console.error("Delete error:", event.target.error);
    };
  }

  // Update an existing transaction
  function updateTransaction(id, newAmount) {
    const transaction = db.transaction([STORE_NAME], "readwrite");
    const store = transaction.objectStore(STORE_NAME);

    const request = store.get(id);

    request.onsuccess = (event) => {
      const data = event.target.result;
      if (data) {
        data.amount = parseFloat(newAmount) * 1000;
        const updateRequest = store.put(data);

        updateRequest.onsuccess = () => {
          console.log(`Transaction with ID ${id} updated`);
          fetchTransactions();
        };
        updateRequest.onerror = (event) => {
          console.error("Update error:", event.target.error);
        };
      }
    };
    request.onerror = (event) => {
      console.error("Fetch error for update:", event.target.error);
    };
  }

  // Fetch all transactions and display them
  function fetchTransactions() {
    const transaction = db.transaction([STORE_NAME], "readonly");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = (event) => {
      const transactions = event.target.result;
      displayTransactions(transactions);
    };
  }

  // Display transactions and calculate the balance
  function displayTransactions(transactions) {
    transactionsList.innerHTML = "";
    let totalBalance = 0;

    const formatAmount = (num) => {
      return new Intl.NumberFormat("fr-FR").format(num);
    };

    transactions.forEach((tx) => {
      totalBalance += tx.amount;
      const li = document.createElement("li");
      li.dataset.id = tx.id;
      const classType = tx.amount >= 0 ? "positive" : "negative";
      li.innerHTML = `
                <span class="transaction-amount ${classType}">
                    ${formatAmount(tx.amount.toFixed(0))} F CFA
                </span>
                <span>
                    ${tx.date}
                </span>
                <div class="actions">
                    <button class="delete-btn" data-id="${
                      tx.id
                    }">Supprimer</button>
                    <button class="edit-btn" data-id="${
                      tx.id
                    }">Modifier</button>
                </div>
            `;
      transactionsList.prepend(li);
    });

    const formatBalance = (num) => {
      return new Intl.NumberFormat("fr-FR").format(num);
    };
    balanceDisplay.textContent =
      formatBalance(totalBalance.toFixed(0)) + " F CFA";
    balanceDisplay.style.color = totalBalance >= 0 ? "#28a745" : "#dc3545";
  }

  // Event listener for the transaction list to handle delete and edit buttons
  transactionsList.addEventListener("click", (event) => {
    if (event.target.classList.contains("delete-btn")) {
      const id = parseInt(event.target.dataset.id);
      if (confirm("Voulez-vous vraiment supprimer cette transaction ?")) {
        deleteTransaction(id);
      }
    } else if (event.target.classList.contains("edit-btn")) {
      const id = parseInt(event.target.dataset.id);
      const currentAmount =
        parseFloat(
          document
            .querySelector(`li[data-id="${id}"] .transaction-amount`)
            .textContent.replace(/[^0-9.-]+/g, "")
        ) / 1000;
      const newAmount = prompt(
        "Entrez le nouveau montant en milliers de F CFA :",
        currentAmount
      );
      if (newAmount !== null && !isNaN(parseFloat(newAmount))) {
        updateTransaction(id, newAmount);
      } else if (newAmount !== null) {
        alert("Montant invalide.");
      }
    }
  });

  // Event listener for the transaction form
  transactionForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const amount = amountInput.value.trim();
    if (amount) {
      addTransaction(amount);
      amountInput.value = "";
    }
  });

  // Event listener for the export button
  exportButton.addEventListener("click", () => {
    const transaction = db.transaction([STORE_NAME], "readonly");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = (event) => {
      const transactions = event.target.result;
      const balance = transactions.reduce((sum, tx) => sum + tx.amount, 0);

      let reportText = `Rapport de transactions :\n\n`;
      transactions.forEach((tx) => {
        const formattedAmount = new Intl.NumberFormat("fr-FR").format(
          tx.amount.toFixed(0)
        );
        reportText += `${formattedAmount} F CFA\n`;
      });
      reportText += `\nSolde total : ${new Intl.NumberFormat("fr-FR").format(
        balance
      )} F CFA`;

      navigator.clipboard
        .writeText(reportText)
        .then(() => {
          alert("Rapport copié dans le presse-papiers !");
        })
        .catch((err) => {
          console.error("Copy error:", err);
          alert("Échec de la copie du rapport.");
        });
    };
  });

  // Initialization
  openDB().then(() => {
    fetchTransactions();
  });
});
