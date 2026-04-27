withOwner(document.currentScript.src.split("/").pop(),async function() {
  const userPermissions = document.body.dataset.userPermissions.split(",") ?? [];
  const ApiEndpoints = {
    listEmployees: "api/list-employees",
    listDrafts: `api/list-my-drafts?type=${CONSTANTS.DRAFT.EMPLOYEE_REGISTRATION}`,
  }

  const cached = {};

  async function cacheOrFetchJSON(url, option) {
    if (cached[url])
      return cached[url];
    if (option?.catchError) {
      try {
        const response = await fetch(url);
        if (response.ok) {
          cached[url] = await response.json();
          return cached[url];
        }
        return null;
      } catch (e) {}
    }
    const response = await fetch(url);
    cached[url] = await response.json();
    return cached[url];
  }

  function getCached(url) {
    if (!cached[url])
      throw new Error(`${url} does not hit`);
    return cached[url];
  }

  function updateCached(url, newValue) {
    if (!cached[url])
      throw new Error(`${url} does not hit`);
    return cached[url] = newValue;
  }

  function simpleTimeAgo(unixTime) {
    const seconds = Math.floor(Date.now() / 1000 - unixTime);
    const units = [
      { label: "year", seconds: 31536000 },
      { label: "month", seconds: 2592000 },
      { label: "day", seconds: 86400 },
      { label: "hour", seconds: 3600 },
      { label: "minute", seconds: 60 },
      { label: "second", seconds: 1 }
    ];

    for (const u of units) {
      const interval = Math.floor(seconds / u.seconds);
      if (interval >= 1)
        return `${interval} ${u.label}${interval > 1 ? "s" : ""} ago`;
    }
    return "just now";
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

  function listStaffs(staffs) {
    let staffsHTML = ``;
    for (let value of Object.values(staffs)) {
      const { 
        id,
        first_name, 
        middle_name,
        last_name, 
        email,
        jobs,
        phone_no,
      } = value;  

      staffsHTML += `
        <tr class="hover:bg-gray-50">
            <td class="px-6 py-4 whitespace-nowrap">
                <div class="font-medium text-gray-900">${last_name}, ${first_name} ${middle_name && middle_name[0].toUpperCase()}.</div> </td>
            <td class="px-6 py-4 whitespace-nowrap text-gray-500">
                ${email ?? ""}
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
                <span class="px-2 py-1 text-xs font-semibold rounded-full">${jobs.position}</span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-gray-500">
                ${phone_no}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-gray-500">
                Secretary
            </td>
            <!-- ICONS -->
            <td class="px-6 py-4 whitespace-nowrap text-right">
                <div class="flex justify-end gap-2">
                    <button
                        data-navfor="?page=view-staff/personal&employee_id=${id}"
                        class="view-employee-btn cursor-pointer text-blue-600 hover:text-blue-700 hover:bg-blue-50 p-2 rounded-md transition-colors">
                        <i data-lucide="eye" class="h-4 w-4"></i>
                    </button>
                    ${userPermissions.includes(CONSTANTS.PERMISSION.MANAGE_EMPLOYEES) ? `
                    <button
                        data-navfor="?page=view-staff/personal&employee_id=${id}&edit_employee"
                        class="view-employee-btn text-gray-600 hover:text-gray-700 hover:bg-gray-50 p-2 rounded-md transition-colors cursor-pointer">
                        <i data-lucide="edit" class="h-4 w-4"></i>
                    </button>
                    <button
                        data-id="${id}"
                        class="delete-employee-btn text-red-600 cursor-pointer hover:text-red-700 hover:bg-red-50 p-2 rounded-md transition-colors"
                        type="button">
                        <i data-lucide="trash-2" class="h-4 w-4"></i>
                    </button>
                    ` : ""}
                </div>
            </td>
         </tr>
         `;
    }
    
    document.querySelector("#staffsContainer").innerHTML = staffsHTML;
    for (let btn of document.querySelectorAll(".view-employee-btn"))
      btn.addEventListener("click", function() { navigatePage(this.dataset.navfor) });
  }

  function initializePageScripts() {
      const modal = document.getElementById("add-staff-modal"); 
      const openModalBtn = document.getElementById("openModalBtn");

      if (openModalBtn && modal) {
          openModalBtn.addEventListener('click', () => {
              modal.classList.remove('hidden');
              // modal.classList.add('flex');
              document.body.style.overflow = 'hidden'; 
          });

          window.closeModal = function() {
              modal.classList.add('hidden');
              document.body.style.overflow = '';
          };

          window.addEventListener('click', function(event) {
              if (event.target === modal) {
                  closeModal();
              }
          });
      }
  }

  async function deleteEmployee(id) {
    const response = await fetch("api/employee", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        id,
        employee: {
          deleted: 1
        }
      })
    });

    return await response.json();
  }

  async function deleteDraft(id) {
    const response = await fetch(`api/my-draft?id=${id}&type=${CONSTANTS.DRAFT.EMPLOYEE_REGISTRATION}`, {
      method: "DELETE",
    });
    return await response.json();
  }

  async function deleteStaff() {
    const reply = await Swal.fire({
      title: 'Are you sure?',
      text: "This action cannot be undone.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete it!'
    })
    if (!reply.isConfirmed) 
      return;
    try {
      if ((await deleteEmployee(this.dataset.id)).success) {
        const staffs = getCached(ApiEndpoints.listEmployees);
        delete staffs[this.dataset.id];
        updateCached(ApiEndpoints.listEmployees, staffs);
        displayStaffs(staffs);
        displayStaffRoles(staffs);
        Swal.fire({
          icon: 'success',
          title: 'Deleted!',
          text: 'The item has been deleted.',
          timer: 1500,
          showConfirmButton: false
        });
        await createNotification({
          type: "employee-deletion",
          message: `Employee Deleted`,
          data: {employee_id: this.dataset.id}
        });
      }
    } catch(e) {
      Swal.fire({
          icon: 'error',
          title: 'Deletion Failed',
          text: 'Something went wrong...',
          timer: 1500,
          showConfirmButton: false
        });
    }
  }

  async function handleDeleteDraft() {
    const reply = await Swal.fire({
      title: 'Are you sure?',
      text: "This action cannot be undone.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete it!'
    })
    if (!reply.isConfirmed) 
      return;
    try {
      if ((await deleteDraft(this.dataset.id)).success) {
        const drafts = getCached(ApiEndpoints.listDrafts);
        delete drafts[this.dataset.id];
        updateCached(ApiEndpoints.listDrafts, drafts);
        listDrafts(drafts);
        document.querySelector("#showDraftsBtn .drafts-total").textContent = Object.keys(drafts).length;
        Swal.fire({
          icon: 'success',
          title: 'Deleted!',
          text: 'The item has been deleted.',
          timer: 1500,
          showConfirmButton: false
        });
        await createNotification({
          type: "draft-deletion",
          message: `Draft Deleted`,
          data: {draft_id: this.dataset.id}
        });
      }
    } catch (e) {
      Swal.fire({
          icon: 'error',
          title: 'Deletion Failed!',
          text: 'Something went wrong...',
          timer: 1500,
          showConfirmButton: false
        });
    }
  }

  function displayStaffs(staffsList) {
    listStaffs(staffsList);
    lucide.createIcons();
    initializePageScripts();
  
    document.querySelectorAll('.delete-employee-btn').forEach(button => {
      button.addEventListener('click', deleteStaff);
    });
    
    const totalStaffs = Object.values(getCached(ApiEndpoints.listEmployees));
    const totalShowingStaffs = Object.values(staffsList);
    for (let el of document.querySelectorAll(".total-employee-showing"))
      el.textContent = totalShowingStaffs.length;
    for (let el of document.querySelectorAll(".total-employee"))
      el.textContent = totalStaffs.length;
  }

  function displayStaffRoles(staffs) {
    const container = document.querySelector("#select-roles");
    container.innerHTML = `<option value="">All Roles</option>` + [...new Set(Object.values(staffs).map(staff => staff.jobs.position))].map(role => {
      return `<option value="${role}">${role}</option>`
    }).join("\n");

    container.addEventListener("change", function() {
      if (this.value.trim())
        displayStaffs(Object.fromEntries(Object.values(staffs).filter(staff => staff.jobs.position == this.value).map(staff => ([staff.id,staff]))))
      else
        displayStaffs(staffs);
    });
  }

  function listDrafts(drafts) {
    let values;
    document.querySelector("#drafts-container").innerHTML = (drafts && (values = Object.values(drafts)).length > 0) ? values.map(draft => {
      const { employee = {} } = draft.data ?? {};
      const name = !employee?.first_name && !employee?.last_name && !employee.middle_name ? "[no name]" : `${employee?.last_name ?? "[no last name]"}, ${employee?.first_name ?? "[no first name]"} ${employee?.middle_name ? employee.middle_name[0] + "." : ""}`;
      return `
        <div class="flex border border-gray-200 px-6 py-5 rounded-2xl bg-white shadow-sm hover:shadow-md transition-shadow duration-200">
          <div class="flex-1 space-y-1 p-3">
            <div class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-400">
              <p class="text-sm text-gray-400">Created At: ${new Date(draft.created_at * 1000).toLocaleDateString("en-US", {year:"numeric",month:"short",day:"numeric"})}</p>
              ${draft.updated_at ? `<p class="text-sm text-gray-400">Last Changed: ${simpleTimeAgo(draft.updated_at)}</p>` : ""}
            </div>
            <p class="text-lg font-semibold text-gray-800">${name}</p>
            <p class="text-sm text-gray-600">${employee?.email || "[no email]"}</p>
            <p class"text-sm text-gray-600">${employee?.phone_no || "[no phone number]"}</p>
          </div>
          <div class="flex items-center ml-6">
            <div class="flex flex-col gap-2 text-right">
              <button data-navfor="?page=add-staff&draft_id=${draft.id}" class="continue-draft text-sm font-semibold text-blue-600 hover:text-blue-700 hover:underline transition cursor-pointer">Continue</button>
              <button data-id="${draft.id}" class="delete-draft text-sm font-semibold text-red-600 hover:text-red-700 transition cursor-pointer">Delete</button>
            </div>
          </div>
        </div>
      `;
    }).join("\n") : "<div class='font-bold p-5 text-center'>No Drafts Found.</div>";

    for (const button of document.querySelectorAll("#drafts-container button.delete-draft"))
      button.addEventListener("click", handleDeleteDraft);
    for (const button of document.querySelectorAll("#drafts-container button.continue-draft")) {
      button.addEventListener("click", function() { 
        document.querySelector("#draft-modal .close-modal").click(); // close the modal.
        navigatePage(this.dataset.navfor);
      });
    }
  }

  function setUpDraftModalListeners() {
    const draftModal = document.querySelector("#draft-modal");
    const showDraftsBtn = document.querySelector("#showDraftsBtn");
    const closeModal = () => {
      draftModal.classList.add("hidden");
      draftModal.style.display = "none";
      document.body.style.overflow = "auto"; 
    };
    showDraftsBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      draftModal.classList.remove("hidden");
      draftModal.style.display = "flex";
      document.body.style.overflow = "hidden";
      listDrafts(getCached(ApiEndpoints.listDrafts));
    });
    showDraftsBtn.querySelector(".drafts-total").textContent = Object.keys(getCached(ApiEndpoints.listDrafts)).length;
    draftModal.querySelector(".close-modal").addEventListener("click",closeModal);
    draftModal.addEventListener("click", (e) => e.target === draftModal && closeModal());
  }

  async function init() {
    await cacheOrFetchJSON(ApiEndpoints.listDrafts);
    const staffs = await cacheOrFetchJSON(ApiEndpoints.listEmployees);
    displayStaffs(staffs);
    displayStaffRoles(staffs);
    document.querySelector("#search-staff").addEventListener("input", function() {
      const value = this.value;
      const filteredStaff = Object.fromEntries(Object.values(getCached(ApiEndpoints.listEmployees))
        .filter(({first_name,middle_name,last_name}) => first_name.startsWith(value) || middle_name.startsWith(value) || last_name.startsWith(value))
        .map((staff => ([staff.id,staff]))));
      displayStaffs(filteredStaff);
    });
    const addStaffBtn = document.querySelector("#addStaffBtn");
    if ([CONSTANTS.PERMISSION.MANAGE_EMPLOYEES,CONSTANTS.PERMISSION.REQUEST_REGISTER_EMPLOYEE].some(perm => userPermissions.includes(perm)))
      addStaffBtn.addEventListener("click", () => navigatePage("?page=add-staff"));
    else 
      addStaffBtn.classList.add("hidden");
    
    setUpDraftModalListeners();
  }
  
  await init();
});
