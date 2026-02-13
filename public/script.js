// Global variables
let lastVisibleDocument = null;
const batchSize = 50; // Number of documents to fetch per batch
let globalDocNumber = 1; // used to display the number of document rows , inside a collection

// Toggles the display of the logout menu
document.getElementById('profileIcon').addEventListener('click', function () {
  var logoutMenu = document.getElementById('logoutMenu');
  logoutMenu.style.display = logoutMenu.style.display === 'none' ? 'block' : 'none';
});

// Logout function
document.getElementById('logoutButton').addEventListener('click', function () {
  // Handle the logic to navigate to the lobby screen
  const auth = getAuth();
  signOut(auth).then(() => {
    // Sign-out successful.
    window.location.href = 'index.html'; //goto lobby screen
  }).catch((error) => {
    // An error happened.
    console.log("login error", error);
  });

});

var userUrl = "";

///////////////////////////////////////////////////////////////////////////////////////////////		
//                            Firebase initialization
///////////////////////////////////////////////////////////////////////////////////////////////

// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import {
  getFirestore,
  doc,
  collection,
  getDocs,
  updateDoc,
  addDoc,
  setDoc,
  query,
  limit,
  startAfter,
  deleteDoc,
  where,
  getDoc,
  Timestamp
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

import { getAuth, signOut } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
import { firebaseConfig } from './config.js';


var globalpath = "";
let fetchData = []

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);


//////////////////////////////////////////////////////////////////////////////
//             hiding HTML elements, before user clicked on "Go"
//////////////////////////////////////////////////////////////////////////////

// Hide both the document and collection sections before checking the path
document.getElementById('messageCreateFirebaseCollection').style.display = 'none';
document.getElementById('createFirebaseCollection').style.display = 'none';
document.getElementById('messageCreateFirebaseDocument').style.display = 'none';
document.getElementById('createFirebaseDocument').style.display = 'none';
document.getElementById('queryButton').style.display = 'none'; // hide query button
document.getElementById('jsonInputArea').style.display = 'none';
// The ''fieldContainer'' contains the two boxes for: "field name" and "field value", which are used for collection query
document.getElementById("inputFieldContainer").style.display = "none";  // Hide the fieldContainer
document.getElementById('saveChanges').style.display = 'none';
document.getElementById('countDocs').style.display = 'none';
document.getElementById('deleteFirebaseDocument').style.display = 'none';
document.getElementById('copyDoc').style.display = 'none';
document.getElementById('pasteDoc').style.display = 'none';
document.getElementById('createNewDoc').style.display = 'none';

//////////////////////////////////////////////////////////////////////////////
///                     listener to "Go" button
//////////////////////////////////////////////////////////////////////////////

//the user type any PATH to access the collection/document. then he clicks "Go"
document.getElementById('goButton').addEventListener('click', async function () {
  // Reset UI elements before processing new input
  resetButtonVisibility(); // Clear the UI for the next cycle of use
  document.getElementById('firestoreContent').addEventListener('scroll', scrollListenerFunction);// Add the scroll event listener

  console.log("Go button clicked, resetting globalDocNumber.");
  //reset this number back to 1. it's downstream later.
  globalDocNumber = 1;

  const path = document.getElementById('firestorePath').value.trim();
  globalpath = path; // Assuming globalpath is defined elsewhere in your script

  if (!path) {
    alert('Please enter a Firestore path.');
    return;
  }

  isPathBlockedByRules(path)
    .then(isBlocked => {
      if (!isBlocked) {
        // Path is not blocked, proceed with your action
        console.log("Path is clear!");
        const pathSegments = path.split('/');
        if (pathSegments.length % 2 === 0) {
          // Path points to a document
          fetchDocument(path);
        } else {

          // Check if the query inputs are provided
          const fieldName = document.getElementById('collectionQueryFieldName').value.trim();
          const fieldValue = document.getElementById('collectionQueryFieldValue').value.trim();

          if (fieldName && fieldValue) {
            // Clear existing content in the 'firestoreContent' element
            const firestoreContent = document.getElementById('firestoreContent');
            if (firestoreContent) {
              firestoreContent.innerHTML = '';
            }
            //show collection's documents based on query
            queryCollectionByField(path, fieldName, fieldValue);
          } else {
            //show all collection's documents
            fetchDocumentsInCollection(path);
          }
        }
      } else {
        // Path is blocked, handle the restriction
        console.log("Path is blocked by rules!");
        displayAlertMessage('Path is blocked');

      }
    })
    .catch(error => {
      // Handle errors during the path check
      console.error("Error checking path:", error);
    });


});

//////////////////////////////////////////////////////////////////////////////
//                      Document
//////////////////////////////////////////////////////////////////////////////


//fetch the document, and display it
async function fetchDocument(path) {

  //any HTML load that happened here, was moved to "adjustButtonVisibility"

  try {
    const docRef = doc(db, path);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      displayDocumentAsJson(docSnap.id, docSnap.data(), path);
    } else {
      console.log("No such document!");
      const outputElement = document.getElementById('firestoreContent');

      //clear UI from <div>
      clearOutputElements(outputElement);

      document.getElementById('messageCreateFirebaseDocument').style.display = 'block';
      document.getElementById('createFirebaseDocument').style.display = 'block';
    }
  } catch (error) {
    console.error("Error fetching document:", error);
    alert("An error occurred while fetching the document. Please check the console for more details."); // User-friendly error message
  }
}

//preserve timestamp from displaying as map field
function serializeData(data) {
  const serializedData = {};

  // Iterate through data fields
  for (const key in data) {
      if (data.hasOwnProperty(key)) {
          const value = data[key];
          if (value instanceof Timestamp) {
              // Handle Firebase Timestamp
              serializedData[key] = value.toDate().toString();
          } else {
              // Handle other types
              serializedData[key] = value;
          }
      }
  }
  return serializedData;
}

//fetch the document, and display it as a (1) editable (2) formatted (3) JSON
function displayDocumentAsJson(docId, data, fullPath) {
  try {
    const outputElement = document.getElementById('firestoreContent');
    if (!outputElement) {
      throw new Error('The "firestoreContent" element was not found in the DOM.');
    }

    //clear UI from <div>
    clearOutputElements(outputElement);

    // Create and append the textarea HTML element, so it will display inside it, the Firebase document as JSON to be edited.
    const textarea = document.createElement('textarea');
    textarea.setAttribute('id', 'textarea');
    textarea.classList.add('text-area')
    const serializedData = serializeData(data); //converting to proper date format from Timestamp
    textarea.value = JSON.stringify(serializedData, null, 4);
    textarea.rows = 20;
    textarea.cols = 60;
    outputElement.appendChild(textarea);

    // get id of Save Changes button
    const saveButton = document.getElementById('saveChanges');

    //after the user edit the JSON file to his liking, he clicks the button to upload his changes to the Firebase document
    saveButton.addEventListener('click', () => updateDocumentFromJson(docId, textarea.value, fullPath));
    // Adjust button visibility as needed
    adjustButtonVisibility('document');
  } catch (error) {
    console.error("Error displaying document as JSON:", error);
    alert("An error occurred while attempting to display the document. Please check the console for more details.");
  }
}


/////////////////////////////////////////////////////////////////////////////////
//                          BUTTONS
/////////////////////////////////////////////////////////////////////////////////

//custom parse to preserve the date and time field from converting into map field while updating.
async function customParse(data) {
  const serializedData = {};

  // Iterate through data fields
  for (const key in data) {
      if (data.hasOwnProperty(key)) {
          const value = data[key];
         if(!isNaN(Date.parse(value))){ 
              // Handle Firebase Timestamp
              serializedData[key] = new Date(value);
          } else {
              // Handle other types
              serializedData[key] = value;
          }
      }
  }

  return serializedData;
}

// a button to edit an existing Firestore document
async function updateDocumentFromJson(docId, jsonString, fullPath) {
  try {
    const parsedData = await JSON.parse(jsonString);
    const updatedData = await customParse(parsedData);
    const docRef = doc(db, fullPath); // Use 'fullPath' which should contain the full path to the document

    // Check if the document forbid any updates.
    const forbidden = await isDocumentForbidChanges(docRef);
    if (forbidden) return; // Abort the update if the document is protected.

    await updateDoc(docRef, updatedData);
    displayAlertMessage('Document updated successfully!');
  } catch (error) {
    console.error("Error updating document:", error);
    alert('Failed to update document. Make sure the JSON format is correct.');
  }
}


// a button to Delete Firestore document
document.getElementById('deleteFirebaseDocument').addEventListener('click', async () => {
  try {
    const docRef = doc(db, globalpath); // Use the globalpath which should be the full path to the document

    // Check if the document forbid any updates.
    const forbidden = await isDocumentForbidChanges(docRef);
    if (forbidden) return; // Abort the update if the document is protected.

    await deleteDoc(docRef);
    displayAlertMessage('Document successfully deleted.');
    document.getElementById('firestoreContent').innerHTML = ''; // Clear the content area
    adjustButtonVisibility('none'); // Hide the buttons
  } catch (error) {
    console.error('Error deleting document:', error);
    alert('Failed to delete document. Make sure the global path is correctly set.');
  }
});



// a button to Copy Firestore document into Clipboard (as Json)
document.getElementById('copyDoc').addEventListener('click', async () => {
  try {
    const docRef = doc(db, globalpath); // Use the globalpath which should be the full path to the document
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const serializedData = serializeData(docSnap.data()); //converting to proper date format from Timestamp before copying
      const docData = JSON.stringify(serializedData, null, 4);
      await navigator.clipboard.writeText(docData);
      displayAlertMessage('Document data copied to clipboard.');
    } else {
      alert("No such document at the specified path!");
    }
  } catch (error) {
    console.error('Error copying document data:', error);
    alert('Failed to copy document data. Make sure the global path is correctly set.');
  }
});




// a button to Paste from Clipboard (a Json) into a Firestore document, and thus replace its data
document.getElementById('pasteDoc').addEventListener('click', async () => {
  try {
    const clipText = await navigator.clipboard.readText();
    const parsedData = JSON.parse(clipText);
    const updatedData = await customParse(parsedData); //custom parse data in clipboard before pasting
    const docRef = doc(db, globalpath); // using globalpath directly

    // Check if the document forbid any updates.
    const forbidden = await isDocumentForbidChanges(docRef);
    if (forbidden) return; // Abort the update if the document is protected.

    await updateDoc(docRef, updatedData);
    displayAlertMessage('Document successfully updated with pasted JSON.');

  } catch (error) {
    console.error('Error updating document:', error);
    if (error.name === 'DOMException') {
      alert('Failed to read from clipboard. Make sure the document is focused (click on the page) and try again.');
    } else {
      alert('Failed to update document. Ensure the clipboard contains valid JSON and the global path is correctly set.');
    }
  }
});

//a button to Count the number of documents in a collection
document.getElementById('countDocs').addEventListener('click', async function () {
  if (globalpath) {
    const snapshot = await getDocs(collection(db, globalpath));
    displayAlertMessage(`Total documents: ${snapshot.size}`);
  }
});

///////////////////////////////////////////////////////////////////////////////////
//                           CREATE FIREBASE DOCUMENT
////////////////////////////////////////////////////////////////////////////////////

// Event listener for the "Create Firebase Document" button
document.getElementById('createFirebaseDocument').addEventListener('click', function () {
  adjustButtonVisibility('jsonInputArea');
});
// Event listener for the "Create this New Doc" button
document.getElementById('createNewDoc').addEventListener('click', async function () {
  // Get the JSON input from the textarea
  const jsonData = document.getElementById('jsonInputA').value;

  try {
    // Parse the JSON input
    const newDocumentData = JSON.parse(jsonData);

    // Ensure globalpath points to a document (it must end with a document ID)
    if (globalpath && globalpath.split('/').length % 2 === 0) {
      // Reference to the document specified by globalpath
      const docRef = doc(db, globalpath);

      try {
        // Create a new document or overwrite an existing document at the path
        await setDoc(docRef, newDocumentData);
        console.log("Document created successfully at:", globalpath);
        alert("Document created/overwritten successfully!");

        // Clear the JSON input area
        document.getElementById('jsonInputA').value = '';

      } catch (error) {
        console.error("Error creating/overwriting document:", error);
        alert("Failed to create/overwrite document. Please check the console for more details.");
      }
    } else {
      // The globalpath is not correctly set to point to a document
      alert("The global path is not set to a document. Please ensure it points to a valid document path.");
    }
  } catch (error) {
    console.error("Invalid JSON input:", error);
    alert("Failed to parse JSON. Please ensure your input is valid JSON.");
  }
});



// A button to create Firebase collection with one document
document.getElementById('createFirebaseCollection').addEventListener('click', async function () {
  // Ensure globalpath points to a collection (it must end with a collection ID)
  if (globalpath && globalpath.split('/').length % 2 !== 0) {
    // Define the data for the new document within the new collection
    const newDocumentData = {
      // Add your data structure here
      // Example:
      createdAt: new Date(),
      title: "Initial Document in New Collection",
      content: "This is the first document in the newly created collection."
    };

    // Reference to the collection specified by globalpath
    const colRef = collection(db, globalpath);

    try {
      // Add a new document to the collection
      const docRef = await addDoc(colRef, newDocumentData);
      console.log("Document created with ID: ", docRef.id, " in collection: ", globalpath);
      alert("Collection and document created successfully!");
    } catch (error) {
      console.error("Error creating collection and document:", error);
      alert("Failed to create collection and document. Please check the console for more details.");
    }
  } else {
    // The globalpath is not correctly set to point to a collection
    alert("The global path is not set to a collection. Please ensure it points to a valid collection path.");
  }
});


// Display The ''fieldContainer'' , which contains the two boxes for: "field name" and "field value", which are used for collection query
document.getElementById('queryButton').addEventListener('click', () => {
  const fieldContainer = document.getElementById("inputFieldContainer");
  fieldContainer.style.display = fieldContainer.style.display === 'none' ? 'inline' : 'none';
})






//////////////////////////////////////////////////////////////////////////////
//                      showing collection's documents
//////////////////////////////////////////////////////////////////////////////

// Fetch documents in a collection with lazy loading support
async function fetchDocumentsInCollection(path) {

  const colRef = collection(db, path);
  let queryConstraints = [limit(50)]; // Define batch size
  if (lastVisibleDocument) {
    queryConstraints.push(startAfter(lastVisibleDocument));
  }
  const querySnapshot = await getDocs(query(colRef, ...queryConstraints));
  console.log(querySnapshot)
  if (!querySnapshot.empty) {
    lastVisibleDocument = querySnapshot.docs[querySnapshot.docs.length - 1];
    displayDocumentsTitles(querySnapshot.docs); // Display titles or modify to show minimal info
  } else {
    const querySnapshot = await getDocs(colRef); //get ref without 'queryConstraints'
    // Check for collection existence
    if (querySnapshot.empty) {
      console.log(`The collection '${path}' does not exist in Firestore.`);
      // UI updates for creating a new collection
      document.getElementById('messageCreateFirebaseCollection').style.display = 'block';
      document.getElementById('createFirebaseCollection').style.display = 'block';
    } else {
      console.log('No more documents available in this collection.');
    }
    lastVisibleDocument = null; // Clear lastVisibleDocument to prevent any issues with subsequent calls 
    queryConstraints = []; // Clear query constraints to prevent any issues with subsequent calls 
    // stop scroll listener to stop further document loading
    document.getElementById('firestoreContent').removeEventListener('scroll', scrollListenerFunction);
  }
  // Additional logic to handle UI changes for "no more documents" etc.
}


// Main function to query collection based on field name and value
async function queryCollectionByField(path, fieldName, fieldValue) {

  // First, always treat the field value as a string and search
  await queryStringField(path, fieldName, fieldValue);

  // If the field value can be a number, search it also as a number
  if (!isNaN(fieldValue) && fieldValue.trim() !== "" && !isNaN(parseFloat(fieldValue))) {
    await queryNumberField(path, fieldName, fieldValue);
  }

  // If the field value can be a boolean, search it also as a boolean
  if (fieldValue.toLowerCase() === 'true' || fieldValue.toLowerCase() === 'false') {
    await queryBooleanField(path, fieldName, fieldValue);
  }

  //making sure the UI buttons will remain even after a failed query
  adjustButtonVisibility('collection'); //No need to call this function  //salman disagree with this code.
}

// Function to query as a string
async function queryStringField(path, fieldName, fieldValue) {
  const colRef = collection(db, path);
  const queryConstraints = [where(fieldName, '==', fieldValue), limit(50)];
  const querySnapshot = await getDocs(query(colRef, ...queryConstraints));
  if (!querySnapshot.empty) {
    displayDocumentsTitles(querySnapshot.docs);
  } else {
    console.log(`No Strings fields with this value, was found in any document in the collection ${fieldName} == ${fieldValue}`);
  }
}

// Function to query as a number
async function queryNumberField(path, fieldName, fieldValue) {
  const colRef = collection(db, path);
  const fieldValueNumber = Number(fieldValue);
  const queryConstraints = [where(fieldName, '==', fieldValueNumber), limit(50)];
  const querySnapshot = await getDocs(query(colRef, ...queryConstraints));
  if (!querySnapshot.empty) {
    displayDocumentsTitles(querySnapshot.docs);
  } else {
    console.log(`No Numbers fields with this value, was found in any document in the collection ${fieldName} == ${fieldValue}`);
  }
}

// Function to query as a boolean
async function queryBooleanField(path, fieldName, fieldValue) {
  const colRef = collection(db, path);
  const fieldValueBoolean = (fieldValue.toLowerCase() === 'true');
  const queryConstraints = [where(fieldName, '==', fieldValueBoolean), limit(50)];
  const querySnapshot = await getDocs(query(colRef, ...queryConstraints));
  if (!querySnapshot.empty) {
    displayDocumentsTitles(querySnapshot.docs);
  } else {
    console.log(`No Boolean fields with this value, was found in any document in the collection ${fieldName} == ${fieldValue}`);
  }
}


// Display document titles or minimal info with a sequence number
function displayDocumentsTitles(docs) {
  const outputElement = document.getElementById('firestoreContent');

  docs.forEach(doc => {
    const p = document.createElement('p');

    // Giving each <p> element a class, so it will be easy to clear from UI later if needed.
    p.classList.add('doc-title'); // Add a specific class to each <p>

    // Here we write the sequence number and the document ID for each row.
    // Using globalDocNumber instead of a local counter.
    p.textContent = `${globalDocNumber} . . . . . . . . . . . . . ${doc.id}`;
    outputElement.appendChild(p);

    globalDocNumber++; // Increment the global document number
  });
  adjustButtonVisibility('collection');
}

// Define the scroll event listener function for lazy loading additional documents
async function scrollListenerFunction() {
  console.log("Scrolling, current globalDocNumber:", globalDocNumber);
  if (this.scrollTop + this.clientHeight >= this.scrollHeight) {
    await fetchDocumentsInCollection(globalpath); // Continue fetching documents
  }
}

//////////////////////////////////////////////////////////////////////////////
//                      showing Collection list
//////////////////////////////////////////////////////////////////////////////

//it's not possible to show collection lists.
//only Firebase Admin SDK can do that.




//////////////////////////////////////////////////////////////////////////////
//                     Random document/field generetor, for testing
//////////////////////////////////////////////////////////////////////////////

// Function to generate a random string
function generateRandomString(length) {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  return result;
}

// Assuming 'db' is your initialized Firestore database from earlier in your code
const exampleCollection = collection(db, "users");

// Function to add a random document
function addRandomDocument() {
  const randomData = {
    name: generateRandomString(5),
    age: Math.floor(Math.random() * 100),
    timestamp: new Date()
  };

  addDoc(exampleCollection, randomData)
    .then(docRef => {
      console.log(`Document added with ID: ${docRef.id}`);
    })
    .catch(error => {
      console.error('Error adding document:', error);
    });
}

// Add multiple random documents
for (let i = 0; i < 5; i++) {
  //addRandomDocument();
}

//////////////////////////////////////////////////////////////////////////////
//                      show/hide , HTML elements
//////////////////////////////////////////////////////////////////////////////


//load important UI elements, for either a collection or a document.
function adjustButtonVisibility(type) {
  // Show or hide buttons based on the type ('document' or 'collection')

  //buttons for document
  document.getElementById('deleteFirebaseDocument').style.display = type === 'document' ? 'block' : 'none';
  document.getElementById('copyDoc').style.display = type === 'document' ? 'block' : 'none';
  document.getElementById('pasteDoc').style.display = type === 'document' ? 'block' : 'none';
  document.getElementById('saveChanges').style.display = type === 'document' ? 'block' : 'none';
  //(We don't need to adjust visibility for textarea, because it's already created elsewhere

  //buttons for collection
  document.getElementById('countDocs').style.display = type === 'collection' ? 'block' : 'none';
  document.getElementById('queryButton').style.display = type === 'collection' ? 'inline' : 'none';
  //Salman says: logics are already implemented outside of this function, so no need to implement it.
  document.getElementById('collectionQueryFieldName').style.display = type === 'collection' ? 'inline' : 'none';
  document.getElementById('collectionQueryFieldValue').style.display = type === 'collection' ? 'inline' : 'none';
  document.getElementById('inputFieldContainer').style.display = type === 'collection' ? 'inline' : 'none';
  document.getElementById('jsonInputArea').style.display = type === 'jsonInputArea' ? 'block' : 'none';
  document.getElementById('createNewDoc').style.display = type === 'jsonInputArea' ? 'block' : 'none';
  document.getElementById('messageCreateFirebaseDocument').style.display = type === 'jsonInputArea' ? 'none' : 'none';
  document.getElementById('createFirebaseDocument').style.display = type === 'jsonInputArea' ? 'none' : 'none';
}



//run this function every time the user click on "Go", to clear the space of the UI, so it can be reused cleanly again.
function resetButtonVisibility() {

  //clear all the document titles , which are <p> elements belong to '.doc-title' class
  const outputElement = document.getElementById('firestoreContent');
  const elementsToRemove = outputElement.querySelectorAll('.doc-title');

  elementsToRemove.forEach(element => {
    outputElement.removeChild(element);
  });


  // Hide a lot of UI stuff, by setting their display style to 'none', if they exist
  const buttonIds = [
    'messageCreateFirebaseCollection',
    'messageCreateFirebaseDocument',
    'saveChanges',
    'createFirebaseDocument',
    'createFirebaseCollection',
    'deleteFirebaseDocument',
    'copyDoc',
    'pasteDoc',
    'countDocs',
    'queryButton',
    'textarea',
    'collectionQueryFieldName',
    'collectionQueryFieldValue',
    'inputFieldContainer',
    'jsonInputArea',
    'createNewDoc'
  ];



  buttonIds.forEach((buttonId) => {
    const element = document.getElementById(buttonId);
    if (element) {
      element.style.display = 'none';
    }
  });
}


//Clear the UI from the <div> . 
//It either clears JSON of the Firestore document. or clears the list of Collection's document titles.
function clearOutputElements(outputElement) {
  // Select all elements with the class 'text-area' within the output element.
  const removeTextArea = outputElement.querySelectorAll('.text-area');
  // Select all elements with the class 'doc-title' within the output element.
  const removeDocTitle = outputElement.querySelectorAll('.doc-title');

  // Check if there are any 'text-area' elements to remove.
  if (removeTextArea) {
    // Iterate over each 'text-area' element and remove it from the output element.
    removeTextArea.forEach(function (element) {
      outputElement.removeChild(element);
    });
  }

  // Check if there are any 'doc-title' elements to remove.
  if (removeDocTitle) {
    // Iterate over each 'doc-title' element and remove it from the output element.
    removeDocTitle.forEach((element) => {
      outputElement.removeChild(element);
    });
  }
}

function displayAlertMessage(message) {
  const alertElement = document.getElementById('alert-message');
  alertElement.textContent = message;
  if (message === 'Document updated successfully!' || message === 'Document is protected from updates.') {
    // Do something if either message matches exactly
    alertElement.style.color = 'white';
    alertElement.style.backgroundColor = 'red';
    alertElement.classList.add('show');
  } else {
    alertElement.style.backgroundColor = '#c6ebf8';
    alertElement.style.color = 'black';
    alertElement.classList.add('show');
  }

  setTimeout(() => {
    alertElement.classList.remove('show');
  }, 500); // Adjust the timeout as needed (in milliseconds)
}

//////////////////////////////////////////////////////////////////////////////
//                      special rules
//////////////////////////////////////////////////////////////////////////////


// This function is meant to prevent the read/write of Firestore document/collection that are not safe to change.
// The rules of which paths are unsafe to access will be saved in the collection "firebaseAltDashRules"
async function isPathBlockedByRules(path) {
  try {
    // Create a reference to the 'rules' document in the 'firebaseAltDashRules' collection
    const rulesDocRef = doc(collection(db, 'firebaseAltDashRules'), 'rules');
    // Attempt to retrieve the 'rules' document
    const rulesDocSnap = await getDoc(rulesDocRef);


    // Check if the document exists.
    if (!rulesDocSnap.exists()) {
      // If the document does not exist, create it with an empty 'rulesArray' field, so the developer doesn't need to bother with making it manually.
      console.log('No such document! Creating one with an empty rules array.');
      await setDoc(rulesDocRef, { pathRulesArray: [] });

      // After we have created the empty set of rules, we are returning false.
      return false;
    } else {
      // If the document exists, retrieve the 'rulesArray' field from the document.
      const pathRulesArray = rulesDocSnap.data().pathRulesArray;

      // Iterate over each string rule in the 'pathRulesArray'.
      for (let rule of pathRulesArray) {
        // Check if the current rule is contained within the provided path.
        if (path.includes(rule)) {
          console.log('path contains rules')
          // If the rule is found within the path, return true.
          // for example, if the path is "somethingcatlolhahasomething", and one of the strings in the pathRulesArray array is "cat", it will return "true".
          return true;
        }
      }

      // If none of the rules are found within the path, return false.
      return false;
    }
  } catch (error) {
    // If an error occurs during the process, log the error and return false.
    console.error("Error fetching document: ", error);
    return false;
  }
}



// Function to check if the document is protected from updates.
async function isDocumentForbidChanges(docRef) {
  try {
    // Use the getDoc function to get the document snapshot.
    const currentDocSnap = await getDoc(docRef);

    // Check if the document exists and has the 'firebaseAltDashDoNotChangeMe' field set to true.
    if (currentDocSnap.exists() && currentDocSnap.data().firebaseAltDashDoNotChangeMe === true) {
      console.log('Document is protected from updates. Aborting the update operation.');
      displayAlertMessage('Document is protected from updates.');
      return true; // Indicate that the document is protected, and forbid any changes.
    } else {
      return false; // Indicate that the document is not protected, and allow any changes.

    }
  } catch (error) {
    // If an error occurs during the process, log it and return 'true' to prevent unintended changes.
    console.error("Error checking document protection: ", error);
    alert('An error occurred while checking document protection.');
    return true; // Assume protection in case of an error.
  }
}



