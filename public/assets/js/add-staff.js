withOwner(document.currentScript.src.split("/").pop(), async function () {
    const nextBtn = document.querySelector('.nextBtn');
    const prevBtn = document.querySelector('.prevBtn');
    const formSteps = document.querySelectorAll('.form-step');
    const stepIndicators = document.querySelectorAll('.step-indicator');
    let currentStep = 0;
    const progressBars = document.querySelectorAll('[class*="progressbar-step-"]');
    const departments = {};    
    let draftId = new URLSearchParams(window.location.search).get("draft_id");
    const employeeDraft = {data:{}};
    const LAGUNA_ZIP_CODES = {
      "Alaminos": "4001",
      "Bay": "4033",
      "Biñan": "4024",
      "Botocan": "4006",
      "Cabuyao": "4025",
      "Calamba City": "4027",
      "Calauan": "4012",
      "Camp Vicente Lim": "4029",
      "Canlubang": "4028",
      "Cavinti": "4013",
      "Famy": "4021",
      "Kalayaan": "4015",
      "Liliw": "4004",
      "Los Baños": "4030",
      "Luisiana": "4032",
      "Lumban": "4014",
      "Mabitac": "4020",
      "Magdalena": "4007",
      "Majayjay": "4005",
      "Nagcarlan": "4002",
      "Paete": "4016",
      "Pagsanjan": "4008",
      "Pakil": "4017",
      "Pangil": "4018",
      "Pila": "4010",
      "Rizal": "4003",
      "San Pablo City": "4000",
      "San Pedro": "4023",
      "Santa Cruz": "4009",
      "Santa Maria": "4022",
      "Santa Rosa City": "4026",
      "Siniloan": "4019",
      "University of the Philippines, Los Baños": "4031",
      "Victoria": "4011"
    };

    async function fetchJSON(url) {
      const response = await fetch(url);
      return await response.json();
    }

    async function createNotification({type,message,data}) {
      const response = await fetch("api/notification", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type,
          message,
          data
        }),
      });
      return await response.json();
    }

    async function imageHashBase64URL(arrayBuffer) {
			const hashBuffer = await crypto.subtle.digest("SHA-256", arrayBuffer);
			const base64 = btoa(String.fromCharCode(...new Uint8Array(hashBuffer)));
			return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
		}

    function unixToInputDate(unix) {
      const date = new Date(unix * 1000);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    }

    function retrieveInputsChange(inputs) {
      const changes = {}; 
      for (let input of inputs) {
        let defaultValue = input.defaultValue;
        if (input.tagName === "SELECT")
          defaultValue = input.querySelector("option[selected]")?.value || input.querySelector("option:first-of-type").value;
        if (input.value != defaultValue || input.hasAttribute("always-included")) 
          changes[input.getAttribute("name")] = input.value;
      }
      return Object.keys(changes).length > 0 ? changes : null;
    }

    function convertListElToData(listEl) {
      const datas = [];
      for (let item of listEl)
        datas.push(retrieveInputsChange(item.querySelectorAll("input[name], select[name], textarea[name]")));
      return datas.every(v => v == null) ? null : datas;
    }

    function gatherFormData(formStep) { 
      const forms = formStep.querySelectorAll("form");
      const data = {};
      for (let form of forms) {
        const type = form.querySelector(":scope > input[type='hidden'][name='type']").value;
        if (form.hasAttribute("form-list")) {
          const changes = convertListElToData(form.querySelectorAll("ul > li"));
          data[type] = changes == null ? null : {
            data: changes,
          };
          continue;
        }
        data[type] = retrieveInputsChange(form.querySelectorAll("input[name], select[name], textarea[name]"));
      }
      const resultingData = Object.fromEntries(Object.entries(data).filter(([_,v]) => v != null))
      return Object.keys(resultingData).length > 0 ? resultingData : null;
    }

    function createFilteredEmptyFormData(form) {
      const formData = new FormData(form);
      for (const [key, value] of formData.entries())
        if (value.trim() === "")
          formData.delete(key);
      return formData;
    }

    const PrepareEmployeeData = {
      employee: function(data) {
        if (data["dob"])
          data["dob"] = new Date(data["dob"]).getTime() / 1000;
        return data;
      },
      jobs: function(data) {
        return data.map(job => {
          if (job.department) {
            job.department_id = job.department;
            job.department = departments[job.department].name;
          }
          return {
            ...job,
          };
        });
      },
    }

    const DraftApi = {
      create: async function(data) {
        const response = await fetch("api/draft", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            "type": CONSTANTS.DRAFT.EMPLOYEE_REGISTRATION,
            "data": data.data,
          })
        });
        if (!response.ok)
          throw new Error("Draft Creation Failed!");
        return await response.json();
      },
      update: async function(data) {
        const response = await fetch("api/draft", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            "id": data.id,
            "type": CONSTANTS.DRAFT.EMPLOYEE_REGISTRATION,
            "data": data.data,
          })
        });
        if (!response.ok)
          throw new Error("Draft Update Failed!");
        return await response.json();
      },
      convertToReal: async function(data) {
        const response = await fetch("api/realize-draft", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            "id": data.id,
          })
        });
        if (!response.ok)
          throw new Error("Draft Conversion Failed!");
        return await response.json();
      },
    }

    const RequestApi = {
      requestRegisterEmployee: async function(data) {
        const response = await fetch("api/request-employee_registration", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            "draft_id": data.draft_id,
            "draft": data.draft,
          })
        });
        if (!response.ok)
          throw new Error("Request register employee failed!");
        return await response.json();
      },
    };

    function attachCityInputListener() {
      for (const input of document.querySelectorAll(".city-input")) {
        input.addEventListener("input", function() {
            const zipInput = this.closest("li").querySelector(".zip-input");
          if (!zipInput) return;

          const inputCity = this.value.trim();
          if (inputCity.length < 2) {
            zipInput.value = "";
            return;
          }
          const matchedCity = findClosestCity(inputCity);
          zipInput.value = matchedCity ? LAGUNA_ZIP_CODES[matchedCity] : "";
        });
      }
    }

    function updatePersonalInfoForm(employeeData) {
      const formStep = document.querySelector(".form-step-1"); 
      const personalInfoForm = formStep.querySelector("form");;
      personalInfoForm.innerHTML = `
        <input type="hidden" name="type" value="employee"/>
          <div>
              <h3 class="text-xl font-semibold text-gray-700 mb-6 pb-3 border-b-2 border-blue-100">Full Name
              </h3>
              <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                      <label class="block text-sm font-semibold text-gray-700 mb-3">First Name <span class="text-red-500">*</span></label>
                      <input type="text" name="first_name" pattern="^[a-zA-Z ]+$" required class="form-input p-2 w-full rounded-xl text-md"
                          placeholder="Enter first name" value="${employeeData.first_name ?? ""}" />
                  </div>
                  <div>
                      <label class="block text-sm font-semibold text-gray-700 mb-3">Middle Name</label>
                      <input type="text" name="middle_name" pattern="^[a-zA-Z ]+$" class="form-input p-2 w-full rounded-xl text-md"
                          placeholder="Enter middle name" value="${employeeData.middle_name ?? ""}"/>
                  </div>
                  <div>
                      <label class="block text-sm font-semibold text-gray-700 mb-3">Last Name <span class="text-red-500">*</span></label>
                      <input type="text" name="last_name" pattern="^[a-zA-Z ]+$" required class="form-input p-2 w-full rounded-xl text-md"
                          placeholder="Enter last name" value="${employeeData.last_name ?? ""}"/>
                  </div>
                  <div>
                      <label class="block text-sm font-semibold text-gray-700 mb-3">Suffix</label>
                      <select name="suffix" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white">
                        <option value="">None</option>
                        ${["JR", "SR", "I", "II", "III", "IV"].map(suffixVal => {
                          return `<option value="${suffixVal}" ${suffixVal == employeeData.suffix ? "selected" : ""}>${suffixVal}</option>`; 
                        })}
                      </select>
                  </div>
              </div>
          </div>

          <div>
              <h3 class="text-xl font-semibold text-gray-700 mb-6 pb-3 border-b-2 border-blue-100">Contact
                  Information</h3>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                      <label class="block text-sm font-semibold text-gray-700 mb-3">Email Address (Optional)</label>
                      <input type="email" name="email" class="form-input p-2 w-full rounded-xl text-md"
                          placeholder="example@email.com" value="${employeeData.email ?? ""}" />
                  </div>
                  <div>
                      <label class="block text-sm font-semibold text-gray-700 mb-3">Phone Number <span class="text-red-500">*</span></label>
                      <input type="tel" name="phone_no" required class="form-input p-2 w-full rounded-xl text-md"
                          placeholder="e.g. +63 912 345 789 or 0923 423 4232" value="${employeeData.phone_no ?? ""}" pattern="^(\\+63\\s?\\d{3}\\s?\\d{3}\\s?\\d{4}|09\\d{2}\\s?\\d{3}\\s?\\d{4})$"/>
                  </div>
              </div>
          </div>

          <div>
              <h3 class="text-xl font-semibold text-gray-700 mb-6 pb-3 border-b-2 border-blue-100">Personal
                  Details</h3>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                      <label class="block text-sm font-semibold text-gray-700 mb-3">Date of Birth <span class="text-red-500">*</span></label>
                      <input type="date" name="dob" required class="form-input p-2 w-full rounded-xl text-md" value="${employeeData.dob ? unixToInputDate(employeeData.dob) : ""}"/>
                  </div>
                  <div>
                    <label class="block text-sm font-semibold text-gray-700 mb-3">Gender <span class="text-red-500">*</span></label>
                    <select name="gender" required class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white">
                      <option value="">Select Gender</option>
                      ${["Male","Female","Other","Prefer not to say"].map(genderVal => {
                        return `<option value="${genderVal}" ${genderVal == employeeData.gender ? "selected" : ""}>${genderVal}</option>`; 
                      })}
                    </select>
                  </div>
              </div>
          </div>
      `;
    }

    function updateAddressesForm(address) {
      let addressHTML = ``;
      for (let value of Object.values(address)) {
        const { street_name, barangay, city, zipcode } = value;
        addressHTML += `
          <li class="space-y-6">
            <div>
                <label class="block text-sm font-semibold text-gray-700 mb-3">Street Address <span class="text-red-500">*</span></label>
                <input type="text" name="street_name" required class="form-input p-2 w-full rounded-xl text-md"
                    placeholder="House number, street name" value="${street_name ?? ""}" />
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                    <label class="block text-sm font-semibold text-gray-700 mb-3">Barangay <span class="text-red-500">*</span></label>
                    <input type="text" name="barangay" required class="form-input p-2 w-full rounded-xl text-md"
                        placeholder="Enter barangay" value="${barangay ?? ""}" />
                </div>
                <div>
                    <label class="block text-sm font-semibold text-gray-700 mb-3">City <span class="text-red-500">*</span></label>
                    <input type="text" name="city" required class="form-input p-2 w-full rounded-xl text-md city-input"
                        placeholder="Enter city" value="${city ?? ""}" />
                </div>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                    <label class="block text-sm font-semibold text-gray-700 mb-3">Zip Code <span class="text-red-500">*</span></label>
                    <input type="text" name="zipcode" required class="form-input p-2 w-full rounded-xl text-md zip-input"
                        placeholder="" readonly value="${zipcode ?? ""}"/>
                </div>
            </div>
          </li>
        `;
      }
      const container = document.querySelector(".form-step-1 form:nth-of-type(2) ul");
      container.innerHTML = addressHTML;

      attachCityInputListener();
    }

    function normalize(str) {
      return str.toLowerCase().replace(/\s+/g, "");
    }

    //Simple validation
    function findClosestCity(input) {
      const normInput = normalize(input);
      if (!normInput || normInput.length < 2) return null; 
      for (let city of Object.keys(LAGUNA_ZIP_CODES)) {
        const normCity = normalize(city);
        if (normCity === normInput || normCity.includes(normInput)) {
          return city;
        }
      }
      return null;
    }

    function updateJobForm(job) {
      let jobHTML = ``;
      for (let value of Object.values(job)) {
        const { position, department, appointment_type, civil_service_eligibility, immediate_supervisor } = value;
        jobHTML += `
          <li class="space-y-10">
            <div>
                <h3 class="text-xl font-semibold text-gray-700 mb-6 pb-3 border-b-2 border-blue-100">Position
                    Details</h3>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div>
                        <label class="block text-sm font-semibold text-gray-700 mb-3">Position <span class="text-red-500">*</span></label>
                        <select name="position" required class="form-input p-2 w-full rounded-xl text-md">
                            <option value="">Select Position</option>
                            ${[
                            "BARANGAY_KAGAWAD","BARANGAY_CAPTAIN",
                            "BARANGAY_SECRETARY","BARANGAY_TREASURER",
                            "SK_CHAIRMAN","BARANGAY_HEALTH_WORKER",
                            "BARANGAY_TANOD","ADMINISTRATIVE_CLERK",
                            "UTILITY_WORKER","DAY_CARE_WORKER"].map(posVal => {
                              return `<option ${posVal === position ? "selected" : ""} >${posVal}</option>`;
                           })}
                        </select>
                    </div>
                    <div>
                        <label class="block text-sm font-semibold text-gray-700 mb-3">Department <span class="text-red-500">*</span></label>
                        <select name="department" required class="form-input p-2 w-full rounded-xl text-md">
                            <option value="">Select Department</option>
                            ${
                              Object.values(departments).map(({id,name}) => {
                                return `<option ${name === department ? "selected" : ""} value="${id}" >${name}</option>`;
                              })
                            }
                        </select>
                    </div>
                </div>
            </div>

            <div>
                <h3 class="text-xl font-semibold text-gray-700 mb-6 pb-3 border-b-2 border-blue-100">Employment
                    Terms</h3>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div>
                        <label class="block text-sm font-semibold text-gray-700 mb-3">Appointment Type <span class="text-red-500">*</span></label>
                        <select name="appointment_type" required class="form-input p-2 w-full rounded-xl text-md">
                            <option value="">Select Type</option>
                            ${[
                            "ORIGINAL","PROMOTION",
                            "TRANSFER","REAPPOINTMENT"].map(appTypeVal => {
                              return `<option ${appTypeVal === appointment_type ? "selected" : ""} >${appTypeVal}</option>`;
                            })}
                        </select>
                    </div>
                    <div>
                        <label class="block text-sm font-semibold text-gray-700 mb-3">Civil Service Eligibility
                            <span class="text-red-500">*</span></label>
                        <select name="civil_service_eligibility" required class="form-input p-2 w-full rounded-xl text-md">
                            <option value="">Select Eligibility</option>
                            ${[
                            "CAREER_SERVICE_PROFESSIONAL","CAREER_SERVICE_SUB_PROFESSIONAL",
                            "PBET","BARANGAY_ELIGIBILITY",
                            "NONE"].map(civServElVal => {
                              return `<option ${civServElVal === civil_service_eligibility ? "selected" : ""} >${civServElVal}</option>`;
                            })}
                        </select>
                    </div>
                </div>
            </div>

            <div>
                <h3 class="text-xl font-semibold text-gray-700 mb-6 pb-3 border-b-2 border-blue-100">Additional
                    Information</h3>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div>
                        <label class="block text-sm font-semibold text-gray-700 mb-3">Immediate Supervisor
                            <span class="text-red-500">*</span></label>
                        <select name="immediate_supervisor" required class="form-input p-2 w-full rounded-xl text-md">
                            <option value="">Select Supervisor</option>
                            ${[
                              "Jesse Alemania",
                              "Irene S. Galupe",
                              "Fracisco Legaspi Jr",
                              "Danilo Briones",
                              "Melgin Casabuena",
                              "Francisco Baterisna",
                              "Maricol De La Paz",
                            ].map(supervisorVal => {
                              return `<option ${supervisorVal === immediate_supervisor ? "selected" : ""} >${supervisorVal}</option>`;
                            })}
                        </select>
                    </div>
                </div>
            </div>
          </li>
        `;
      }
      document.querySelector(".form-step-1 form:nth-of-type(3) ul").innerHTML = jobHTML;
    }

    function updateEmergencyContactForm(emergencyContacts) {
      let emergencyContactHTML = ``;
      for (let value of Object.values(emergencyContacts)) {
        const { fullname, relationship, phone_no, email, address, is_primary } = value;
        emergencyContactHTML += `
        <li class="space-y-10">    
          <div>
              <h3 class="text-xl font-semibold text-gray-700 mb-6 pb-3 border-b-2 border-blue-100">Contact
                  Person</h3>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                      <label class="block text-sm font-semibold text-gray-700 mb-3">Full Name <span class="text-red-500">*</span></label>
                      <input type="text" name="fullname" pattern="^[a-zA-Z ]+$" required class="form-input p-2 w-full rounded-xl text-md"
                          placeholder="Enter full name" value="${fullname ?? ""}" />
                  </div>
                  <div>
                      <label class="block text-sm font-semibold text-gray-700 mb-3">Relationship <span class="text-red-500">*</span></label>
                      <select name="relationship" required class="form-input p-2 w-full rounded-xl text-md">
                            <option value="">Select Relationship</option>
                            ${[
                              'Spouse',
                              'Parent',
                              'Sibling'
                            ].map(relationshipVal => {
                              return `<option ${relationshipVal === relationship ? "selected" : ""} >${relationshipVal}</option>`
                            })}
                        </select>
                  </div>
              </div>
          </div>

          <div>
              <h3 class="text-xl font-semibold text-gray-700 mb-6 pb-3 border-b-2 border-blue-100">Contact
                  Information</h3>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                      <label class="block text-sm font-semibold text-gray-700 mb-3">Phone Number <span class="text-red-500">*</span></label>
                      <input type="tel" name="phone_no" required class="form-input p-2 w-full rounded-xl text-md"
                          placeholder="e.g. +63 912 345 789 or 0923 423 4232" value="${phone_no ?? ""}" pattern="^(\\+63\\s?\\d{3}\\s?\\d{3}\\s?\\d{4}|09\\d{2}\\s?\\d{3}\\s?\\d{4})$"/>
                  </div>
                  <div>
                      <label class="block text-sm font-semibold text-gray-700 mb-3">Email Address</label>
                      <input type="email" name="email" class="form-input p-2 w-full rounded-xl text-md"
                          placeholder="example@email.com" value="${email ?? ""}"/>
                  </div>
              </div>
          </div>

          <div>
              <h3 class="text-xl font-semibold text-gray-700 mb-6 pb-3 border-b-2 border-blue-100">Address
              </h3>
              <div>
                  <label class="block text-sm font-semibold text-gray-700 mb-3">Complete Address <span class="text-red-500">*</span></label>
                  <textarea rows="5" name="address" required minlength="10" class="form-input p-2 w-full rounded-xl text-md resize-none"
                      placeholder="Enter complete address" >${address ?? ""}</textarea>
              </div>
          </div>

          <div class="bg-blue-50 p-6 rounded-2xl border-2 border-blue-200">
              <div class="flex items-center">
                  <input type="checkbox" name="is_primary" value="0" id="is_primary"
                      class="h-6 w-6 text-blue-600 rounded-lg focus:ring-blue-500 border-gray-300" checked="${Boolean(is_primary)}" />
                  <label for="is_primary" class="ml-4 text-base font-semibold text-gray-700">
                      Set as Primary Emergency Contact
                  </label>
              </div>
              <p class="text-sm text-gray-600 mt-3">This contact will be reached first in case of emergencies
              </p>
          </div>
        </li>`;
        document.querySelector(".form-step-2 form ul").innerHTML = emergencyContactHTML;
      }
    }

    function renderFileList(documents) {
      document.querySelector("#document-input-src").value = documents.map(doc => doc.url).join(",");
      document.querySelector("#file-list").insertAdjacentHTML("beforeend", (documents.map(doc => {
      return `
      <li class="flex justify-between items-center bg-gray-100 p-3 rounded-lg gap-4">
          <div class="flex items-start gap-3">
              <!-- prvei -->
              <div class="w-24 h-24 bg-white border rounded-lg flex items-center justify-center overflow-hidden">
                  ${
                    doc.file_type && doc.file_type.match(/jpg|jpeg|png/i)
                      ? `<img src="${doc.url}" class="w-full h-full object-cover" />`
                      : `<div class="text-xs text-gray-500">No Preview</div>`
                  }
              </div>
               <!-- info -->
              <div class="flex flex-col">
                  <span class="font-semibold text-gray-800 text-sm">
                      ${doc.name || "Unnamed File"}
                  </span>
                  <a href="${doc.url}" 
                    target="_blank"
                    class="text-blue-600 text-xs hover:underline break-all max-w-[250px]">
                    ${doc.url}
                  </a>
                  <input type="hidden" name="url" always-included value="${doc.url}" />
                  <input type="hidden" name="name" always-included value="${doc.name}" />
                  <input type="hidden" name="file_type" always-included value="${doc.file_type}" />
              </div>
          </div>
          <button type="button"
              class="remove-document text-red-500 text-sm font-semibold hover:underline">
              Remove
          </button>
      </li>`;
      })).join("\n"));
    }

    function updateBiometricForm(employee) {
      document.querySelector(".form-step-3 form:nth-of-type(2)").innerHTML = `
        <input type="hidden" name="type" value="biometrics" />
        <div>
            <h3 class="text-xl font-semibold text-gray-700 mb-6 pb-3 border-b-2 border-blue-100">
                Fingerprint
            </h3>
            <div class="space-y-6">
                <div>
                    <label class="block text-sm font-semibold text-gray-700 mb-3">Biometric ID <span class="text-red-500">*</span></label>
                    <input type="number" name="biometric_id"
                        class="form-input p-2 w-full rounded-xl text-md" required value="${employee.biometric_id ?? ""}"/>
                    <p class="text-sm text-gray-500 mt-2">Please provide the correct id of the employee after they register in the biometric device.</p>
                </div>
            </div>
        </div>
      `;
    }

    async function loadDraft(draftId) {
      const draftData = await fetchJSON(`api/my-draft?id=${draftId}&type=${CONSTANTS.DRAFT.EMPLOYEE_REGISTRATION}`);
      const { data: { employee = {}, addresses = [], jobs = [], emergency_contacts = [], documents = [] }} = draftData; 
      Object.assign(employeeDraft, draftData);
      updatePersonalInfoForm(employee);
      updateBiometricForm(employee);
      if (Object.keys(addresses).length)
        updateAddressesForm(addresses);
      if (Object.keys(jobs).length)
        updateJobForm(jobs);
      if (Object.keys(emergency_contacts).length)
        updateEmergencyContactForm(emergency_contacts);
      if (Object.keys(documents).length)
        renderFileList(Object.values(documents));
    }

    const formSubmitHandlers = {
      "form-step-1": async function(data) {
        if (data.employee) {
          const employeeData = PrepareEmployeeData.employee(data.employee);
          employeeDraft.data["employee"] = {
            ...(employeeDraft.data?.["employee"] ?? {}),
            ...employeeData,
          };
          updatePersonalInfoForm(employeeDraft.data["employee"]);
        }
        if (data.addresses && data.addresses.data) {
          employeeDraft.data["addresses"] = [{...(employeeDraft.data?.["addresses"]?.[0] ?? {}),...data.addresses.data[0]}];
          updateAddressesForm(employeeDraft.data["addresses"]);
        }
        if (data.jobs && data.jobs.data) {
          const jobsData = PrepareEmployeeData.jobs(data.jobs.data ?? []);
          employeeDraft.data["jobs"] = [{...(employeeDraft.data?.["jobs"]?.[0] ?? {}),...jobsData[0]}];
          updateJobForm(employeeDraft.data["jobs"]);
        }
        if (!draftId) {
          const draft = await DraftApi.create(employeeDraft);
          Object.assign(employeeDraft,draft);
          const url = new URL(location);
          url.searchParams.set("draft_id", draft.id);
          draftId = draft.id;
          setPageUrl(url);
        } else
          await DraftApi.update(employeeDraft); 
      },
      "form-step-2": async function(data) {
        if (data.emergency_contacts && data.emergency_contacts.data) {
          employeeDraft.data["emergency_contacts"] = [{...(employeeDraft.data?.["emergency_contacts"]?.[0] ?? {}),...data.emergency_contacts.data[0]}];
          updateEmergencyContactForm(employeeDraft.data["emergency_contacts"]);
          await DraftApi.update(employeeDraft); 
        }
      },
      "form-step-3": async function(data) {
        if (data.documents && data.documents.data) {
          employeeDraft.data["documents"] = data.documents.data
          emptyFileList();
          renderFileList(employeeDraft.data["documents"]);
        }
        if (data.biometrics) {
          employeeDraft.data["employee"] = {
            ...(employeeDraft.data?.["employee"] ?? {}),
            biometric_id: data.biometrics.biometric_id,
          };
          updateBiometricForm(employeeDraft.data["employee"]);
        }
        await DraftApi.update(employeeDraft); 
      }
    };
 
    function updateStepIndicator(step) {
        stepIndicators.forEach((indicator, index) => {
            const circle = indicator.querySelector('.step-circle');
            const title = indicator.querySelector('.step-title');
            
            if (index === step) {
                circle.className = 'step-circle flex items-center justify-center w-10 h-10 rounded-full border-2 border-blue-600 bg-blue-100 text-blue-600';
                title.className = 'step-title text-sm font-medium text-blue-600';
            } else if (index < step) {
                circle.className = 'step-circle flex items-center justify-center w-10 h-10 rounded-full border-2 border-green-600 bg-green-100 text-green-600';
                title.className = 'step-title text-sm font-medium text-green-600';
            } else {
                circle.className = 'step-circle flex items-center justify-center w-10 h-10 rounded-full border-2 border-gray-400 text-gray-400 bg-white';
                title.className = 'step-title text-sm font-medium text-gray-400';
            }
        });
    }

    function copyForm(form) {
       const clone = form.cloneNode(true);
       const originalInputs = form.querySelectorAll("input, textarea, select");
       const clonedInputs = clone.querySelectorAll("input, textarea, select");
       originalInputs.forEach((el, i) => {
         clonedInputs[i].value = el.value;
         if (el.type === "checkbox" || el.type === "radio")
           clonedInputs[i].checked = el.checked;
       });
      return clone;
    }

    function displayReview() {
      const formStep4 = document.querySelector(".form-step-4");
      formStep4.innerHTML = "";
      for (let formStep of formSteps) {
        if (formStep.matches(".form-step-4"))
          break;
        const forms = formStep.querySelectorAll("form");
        for (let form of forms) {
          if (form.matches("#add-documents")) 
            formStep4.insertAdjacentHTML("beforeend",`<form><h3 class="text-xl font-semibold text-gray-700 mb-6 pb-3 border-b-2 border-blue-100 mt-10">Document Upload</h3>` +  document.querySelector("#file-list").outerHTML + `</form>`);
          else
            formStep4.appendChild(copyForm(form));
        }
      }
      for (let input of formStep4.querySelectorAll(".form-step-4 input, .form-step-4 textarea"))
        input.setAttribute("readonly",true); 
      for (let clickable of formStep4.querySelectorAll(".form-step-4 button, .form-step-4 select, .form-step-4 input[type='checkbox']"))
        clickable.setAttribute("disabled",true); 
      for (let button of formStep4.querySelectorAll(".remove-document"))
        button.remove();
    }

    function displayDepartments() {
      for (let li of document.querySelectorAll("#add-jobInformation ul li")) {
        const departmentSelect = li.querySelector("select[name='department']");
        departmentSelect.innerHTML = `<option value="">Select Department</option>
          ${
            Object.values(departments).map(({id,name}) => {
              return `<option value="${id}">${name}</option>`;
            })
          }
        `;
      }
    }

    function showStep(step) {
        formSteps.forEach((form, index) => {
            if (index === step) {
                form.classList.remove('hidden');
            } else {
                form.classList.add('hidden');
            }
        });

        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });

        updateStepIndicator(step);


        prevBtn.disabled = step === 0;
        if (step === 0) {
            prevBtn.className = 'prevBtn px-6 py-2 rounded-lg bg-gray-200 text-gray-400 cursor-not-allowed';
        } else {
            prevBtn.className = 'prevBtn px-6 py-2 rounded-lg bg-gray-200 text-gray-600 hover:bg-gray-300 transition-colors cursor-pointer';
        }


        if (step === formSteps.length - 1) {
            nextBtn.textContent = 'Submit Registration';
            nextBtn.className = 'nextBtn px-6 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700 transition-colors';
            displayReview();  
        } else {
            nextBtn.textContent = 'Next Step';
            nextBtn.className = 'nextBtn px-6 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors';
        }
    }

    function getFieldsError(form) {
      for (let field of form.querySelectorAll('input[name], select[name], textarea[name]')) {
        if (field.hasAttribute("required") && field.value.trim() === "")
          return {field, errMsg: "Please fill in all required fields before proceeding."};
        if (!field.value)
          continue;
        if (field.type === "tel") {
          const phonePattern = /^(\+63\s?\d{3}\s?\d{3}\s?\d{4}|09\d{2}\s?\d{3}\s?\d{4})$/;
          if (!phonePattern.test(field.value)) {
            return { field, errMsg: "Invalid phone number format! Example: +63 912 345 6789" };
          }
        }
        // Just some precautionary measures since we still don't have names for dropdowns
        if (field.name === "immediate_supervisor") {
            const namePattern = /^[A-Za-z\s]+$/;
            if (!namePattern.test(field.value.trim())) {
              return { field, errMsg: "Supervisor name cannot contain numbers or symbols!" };
            }
          } 
        const pattern = field.getAttribute("pattern");
        if (pattern && !new RegExp(pattern).test(field.value)) 
          return {field, errMsg: `Inputted value doesn't match expected!`};
        if (field.type === "email" && !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(field.value))
          return { field, errMsg: "Invalid Email!" };
        if (field.tagName === "TEXTAREA" && field.name === "address") {
          const trimmedValue = field.value.replace(/\s+/g, ' ').trim();
          if (trimmedValue.length < 10) {
            return {
              field,
              errMsg: "Address must be at least 10 characters long."
            };
          }
        }
        if (field.name === "dob") {
          const dob = new Date(field.value);
          const minDate = new Date();
          minDate.setFullYear(minDate.getFullYear() - 18);

          if (dob > minDate) {
            return {
              field,
              errMsg: "Employee must be at least 18 years old."
            };
          }
        }
      }
    }
    function resetFormErrorDisplay(form) {
      for (let field of form.querySelectorAll("input, select"))
        field.classList.remove("!border-red-300");
      if (form.querySelector(".error-message"))
        form.querySelector(".error-message").remove();
    }

    nextBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        const formStep = formSteps[currentStep];
        resetFormErrorDisplay(formStep);
        const fieldsError = getFieldsError(formStep);
        const CompletionAction = {
          "REGISTER": async function() {
            const newUser = await DraftApi.convertToReal({id: draftId});
            await Swal.fire({
              icon: 'success',
              title: 'Employee Registered!',
              html: `
                <span>New Employee Login Credentials:</span>
                <div>
                  <label for="username">username:</label>
                  <input type="text" name="username" class="form-input p-2 rounded-xl" value="${newUser.username}" />
                </div>
                <div>
                  <label for="password">password:</label>
                  <input type="text" name="password" class="form-input p-2 rounded-xl" value="${newUser.password}" />
                </div>
              `,
              allowOutsideClick: false,
            });
            await createNotification({
              type: "employee-registration-completion",
              message: `Employee Registration Completed`,
              data: {user: newUser},
            });
          },
          "REQUEST_REGISTER": async function() {
            await RequestApi.requestRegisterEmployee({draft_id: employeeDraft.id, draft: employeeDraft});
            await Swal.fire({
              icon: 'success',
              title: 'Employee Added ',
              text: 'Waiting for GMAC approval!',
              allowOutsideClick: false,
              showConfirmButton: false,
              timer: 1500,
            });
          },
        };
        if (!fieldsError) {
          try {
            if (currentStep === formSteps.length - 1) {
              const permissions = document.body.dataset.userPermissions.split(",");
              await CompletionAction[permissions.includes(CONSTANTS.PERMISSION.MANAGE_EMPLOYEES) ? "REGISTER" : "REQUEST_REGISTER"](); 
              location.assign("dashboard?page=add-staff");
            } else {
              const dataGathered = gatherFormData(formStep);
              if (dataGathered)
                await formSubmitHandlers[`form-step-${currentStep + 1}`](dataGathered);
              const currentBars = document.querySelectorAll(`.progressbar-step-${currentStep}`);
              currentBars.forEach(bar => {
                bar.style.width = "100%";
                bar.classList.add("bg-green-500");
              });

              await Swal.fire({
                icon: 'success',
                title: 'Step Completed!',
                text: 'Step completed, proceeding to next step...',
                showConfirmButton: false,
                timer: 1500
              });
              currentStep++;
              document.querySelector('.steps-count').textContent = ` ${currentStep + 1}`;
              showStep(currentStep);
            }
          } catch (e) {
            console.log("Eurka!", e);
            Swal.fire({
                icon: 'error',
                title: 'Registration Failed!',
                text: 'Something went wrong please try again.',
                showConfirmButton: false,
                timer: 1500
            });
          }
        } else {
            let errorMsg = formStep.querySelector('.error-message');
            if (!errorMsg) {
                errorMsg = document.createElement('div');
                errorMsg.className = 'error-message bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mt-4';
                errorMsg.textContent = fieldsError.errMsg;
                formStep.appendChild(errorMsg);
            }
            if (fieldsError.field) {
                fieldsError.field.classList.add("!border-red-300");
                fieldsError.field.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    });

    prevBtn.addEventListener('click', (e) => {
        e.preventDefault();
        if (currentStep > 0) {
            const currentBars = document.querySelectorAll(`.progressbar-step-${currentStep}`);
            currentBars.forEach(bar => bar.style.width = "0%");
            
            currentStep--;
             document.querySelector('.steps-count').textContent = ` ${currentStep + 1}`;
            showStep(currentStep);
        }
    });



    document.addEventListener('input', (e) => {
        if (e.target.matches('input, select')) {
            e.target.classList.remove('border-red-500');
        }
    });

    showStep(currentStep);

    async function uploadToCloud(data, uploadKey) {
      const formData = new FormData();
      const { file, publicId } = data;
      const type = file.type.split("/").includes("image") ? "image" : "raw";

      formData.append("file", file);
      formData.append("api_key", uploadKey.api_key);
      formData.append("timestamp", uploadKey.timestamp);
      formData.append("signature", uploadKey.signature);
      formData.append("public_id", publicId);
      formData.append("unique_filename", false);
      formData.append("overwrite", false);
      formData.append("folder", uploadKey.folder);
      formData.append("resource_type", type);

      const response = await fetch(`https://api.cloudinary.com/v1_1/${uploadKey.cloud_name}/${type}/upload`, 
      {
        method: "POST",
        body: formData
      });
      if (!response.ok)
        throw new Error("Upload Failed!");
      return await response.json();
    }

    async function isExistsInCloud(publicId, cloudname) {
      try {
        const url = `https://res.cloudinary.com/${cloudname}/image/upload/v1756796419/documents/${publicId}`;
        const response = await fetch(url, {
          method: "HEAD",
        });
        if (response.ok)
          return url;
      } catch (e) { return null };
      return null;
    }

    function emptyFileList() {
      document.querySelector("#file-list").innerHTML = "";
    }

    async function draftDataWorker() {
      try {
        let changed = false;
        for (let i = 0;i < formSteps.length - 1;i++) { // last one is for review only
          const dataGathered = gatherFormData(formSteps[i]);
          if (dataGathered) {
            changed = true;
            await formSubmitHandlers[`form-step-${i + 1}`](dataGathered);
          }
        }
        if (changed)
          Toastify({
            text: "Draft Updated",
            duration: 3000,
            gravity: "bottom",
          }).showToast();
      } catch (e) {
        Toastify({
          text: "Draft Update Failed!",
          duration: 3000,
          gravity: "bottom",
          backgroundColor: "oklch(64.5% 0.246 16.439)",
        }).showToast();
        console.log(e);
      }
    }

    document.querySelector("#document-input").addEventListener("change", async function() {
       const MAX_FILE_SIZE = 5 * 1024 * 1024;
       for (let file of this.files) {
        if (file.size > MAX_FILE_SIZE) {
          await Swal.fire({
            icon: "error",
            title: "File Too Large",
            text: `"${file.name}" exceeds the 5MB file size limit.`,
          });
          this.value = "";
          return;
          }
        }
        Swal.fire({
          title: "Please wait!",
          html: "Processing Documents...",
          allowOutsideClick: false,
        });
        Swal.showLoading();
        const docs = [];
        for (let file of this.files) {
          let retry = 3;
          let done = false;
          let url;
          let fileType = /[^.]+$/.exec(file.name);
          fileType = fileType && fileType[0];
          const arrayBuffer = await file.arrayBuffer();
          const publicId = await imageHashBase64URL(arrayBuffer);
          const uploadKey = await fetchJSON(`api/image_upload_url?public_id=${publicId}`);
          url = await isExistsInCloud(publicId, uploadKey.cloud_name) 
          if (url) {
             docs.push({url,name:file.name,fileType});
             continue;
          }
          while (!done && retry > 0) {
            try {
              const imgData = await uploadToCloud({publicId,file},uploadKey);
              url = imgData.url; 
              done = true; 
            } catch (e) {
              retry--;
            }
          }
          if (!retry && !done) {
            Swal.fire({
              icon: "error",
              title: "Upload Failed",
              text: "Document upload failed please try again!",
            });
            return;
          }
          docs.push({url,name:file.name,fileType});
        }
        renderFileList(docs.map(({url,name,fileType}) => ({name,url, file_type:fileType})));
        Swal.fire({
          icon: "success",
          title: "Documents Uploaded!",
          text: "Documents uploaded to the cloud",
        });
        Swal.hideLoading();
    });


    document.querySelector("#file-list").addEventListener("click", (e) => {
        if (e.target.matches("button.remove-document")) {
          const fileList = document.querySelector("#file-list");
          const target = e.target.closest("li");
          fileList.removeChild(target);
          if (!fileList.children.length)
            document.querySelector("#document-input-src").value = "";
        }
    });

    document.querySelector("#search-file").addEventListener("input", function (e) {
      const fileLists = document.querySelectorAll("#file-list > li"); 
      const search = this.value;
      for (let item of fileLists) {
        const name = item.querySelector("input[name='name']")?.value;
        const url = item.querySelector("input[name='url']")?.value;
        if (name.indexOf(search) == -1 && url.indexOf(search) == -1) 
          item.classList.add("hidden");
        else
          item.classList.remove("hidden");
      }
    });

    async function init() {
      const departmentList = await fetchJSON("api/list-departments");
      Object.assign(departments, departmentList);
      displayDepartments();
      attachCityInputListener();
      if (draftId)
        loadDraft(draftId);
      setInterval(draftDataWorker,30000);
    }
    await init();

    runBeforeUnload(() => {
      (async () => {
        await draftDataWorker();
        for (let toast of document.querySelectorAll(".toastify"))
          toast.remove();
      })();
    });
});
