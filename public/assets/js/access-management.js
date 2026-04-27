withOwner(document.currentScript.src.split("/").pop(),async function() {
  const Endpoint = {
    listUsers: "api/list-users",
    listRoles: "api/list-roles",
  };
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

  function retrieveInputsChange(inputs) {
    const changes = {}; 
    for (let input of inputs) {
      if (input.tagName === "INPUT" && input.type == "checkbox" && input.hasAttribute("multiple-check") && input.checked != input.defaultChecked) {
        const name = input.getAttribute("name");
        const index = input.getAttribute("multiple-check");
        if (!changes[name])
          changes[name] = [];
        changes[name][index] = input.checked;
      } else {
        let defaultValue = input.defaultValue;
        if (input.tagName === "SELECT")
          defaultValue = input.querySelector("option[selected]")?.value;
        if (input.value != defaultValue || input.hasAttribute("always-included")) 
          changes[input.getAttribute("name")] = input.value;
      }
    }
    return changes;
  }

  function gatherFormData(formContainer) { 
    const forms = formContainer.querySelectorAll("form");
    const data = {};
    for (let form of forms) {
      const type = form.dataset.type;
      data[type] = retrieveInputsChange(form.querySelectorAll("input[name], select[name], textarea[name]"));
    }
    return data;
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

  async function updateUserRoles(userId, roles) {
    const response = await fetch("api/update-access", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({user_id: userId, roles})
    });
    return await response.json();
  }

  const isPatternExists = (str,ptrn) => str && str.indexOf(ptrn) != -1;

  function closeModal(modal) {
    modal.classList.add("hidden");
    modal.style.display = "none";
    modal.classList.remove("modal-opened");
    if (!document.querySelectorAll(".modal-opened").length)
      document.body.style.overflow = "auto";
  }

  function openModal(modal) {
    modal.classList.remove("hidden");
    modal.classList.add("modal-opened");
    modal.style.display = "flex";
    document.body.style.overflow = "hidden";
  }

  function displayAvailableRoles(availableRoles) {
    const availableRolesContainer = document.querySelector("#available-roles");
    availableRolesContainer.innerHTML = "<option></option>" +  availableRoles?.map(role => `
      <option value="${role}">${role}</option>
    `).join("\n");
  }

  function displayRolePermissionList(role) {
    const userId = document.querySelector("#edit-access-modal").dataset.user_id;
    const activePermissions = getCached(Endpoint.listUsers)[`${userId}_draft`]?.roles?.[role] ?? [];
    document.querySelector("#permissions-list").innerHTML = getCached(Endpoint.listRoles)[role]?.map((perm,i) => `
      <label class="cursor-pointer">
        <input type="checkbox" multiple-check="${i}" ${activePermissions.includes(perm) ? "checked" : ""} name="permissions" value="${perm}" class="peer hidden" />
        <span class="px-5 py-3 rounded-sm border border-gray-300 text-gray-600 text-sm 
          peer-checked:bg-gray-500 peer-checked:text-white peer-checked:border-white-100
          transition-all duration-200">
          ${perm.toUpperCase()}
        </span>
      </label> 
    `).join("\n");
  }

  function removeUserRole(role) {
    const users = getCached(Endpoint.listUsers);
    const userId = document.querySelector("#edit-access-modal").dataset.user_id;
    const user = users[`${userId}_draft`];
    delete user.roles[role];
    updateCached(Endpoint.listUsers, users);
    return user.roles;
  }

  function displayUserRoles(roles) {
    const userRolesHTMLs = roles && Object.keys(roles).length ? Object.entries(roles).map(([role,perms]) => {
      return `
        <div>
          <div class="flex gap-x">
            <div class="flex-1 font-bold">
              ${role.toUpperCase()}
            </div> 
            <div class="flex flex-2 gap-x-2 items-center justify-between">
              <div class="border p-4 flex-1 flex flex-wrap gap-2">
              ${perms.length ? perms.map(p => (`
                <div class="inline-block p-2 bg-orange-500 text-xs text-white font-bold">
                  ${p.toUpperCase()}
                </div> 
              `)).join("\n") : "No permissions."}
              </div>
              <div class="flex items-center gap-x-2">
                <button data-role="${role}" class="addPermissionBtn bg-green-600 hover:bg-green-700 h-content px-4 py-2 text-white text-sm rounded-md flex items-center gap-1 transition-colors cursor-pointer">
                  <i data-lucide="plus" class="h-4 w-4"></i>
                  Add
                </button> 
                <button data-role="${role}" class="removeRoleBtn cursor-pointer bg-red-500 rounded-md p-2 hover:bg-red-700">
                  <i data-lucide="trash" class="h-4 w-4"></i>
                </button>      
              </div>
            </div>
          </div>
        </div>
      `
    }).join(`<div class="bg-gray-100 h-0.5"></div>`) :
    `No roles found.`;
    const userRolesContainer = document.querySelector("#user-roles");
    userRolesContainer.innerHTML = userRolesHTMLs;
    for (const addBtn of userRolesContainer.querySelectorAll(".addPermissionBtn")) {
      addBtn.addEventListener("click", function() {
        const role = this.dataset.role;
        const editPermissionsModal = document.querySelector("#edit-permissions-modal");
        editPermissionsModal.dataset.role = role; 
        displayRolePermissionList(role);
        openModal(editPermissionsModal);
      });
    }
    for (const removeBtn of userRolesContainer.querySelectorAll(".removeRoleBtn")) {
      removeBtn.addEventListener("click", function() {
        displayUserRoles(removeUserRole(this.dataset.role));
      });
    }
    lucide.createIcons();
  }


  function openEditAccessModal(userId) {
    const editAccessModal = document.querySelector("#edit-access-modal");
    const { username, roles, employee: {first_name,middle_name,last_name,email,phone_no}} = getCached(Endpoint.listUsers)[userId];
    editAccessModal.querySelector(".user-fullname").textContent = `${first_name ?? ""} ${middle_name ?? ""} ${last_name ?? ""}`;
    editAccessModal.querySelector(".user-name").textContent = username;
    editAccessModal.querySelector(".user-email").textContent = email;
    editAccessModal.querySelector(".user-phone").textContent = phone_no;
    displayUserRoles(roles);
    editAccessModal.dataset.user_id = userId;
    const users = getCached(Endpoint.listUsers);
    console.log(users);
    users[`${userId}_draft`] = JSON.parse(JSON.stringify(users[userId])); // create a draft copy of user
    updateCached(Endpoint.listUsers, users);
    openModal(editAccessModal);
  }

  function listUsers(users) { let usersHTML = ``;
    for (let value of Object.values(users)) {
      const { 
        id,
        username, 
        employee: {
          first_name,
          middle_name,
          last_name,
          email,
          phone_no
        }, 
      } = value;  

      usersHTML += `
        <tr class="hover:bg-gray-50">
            <td class="px-6 py-4 whitespace-nowrap">
                <div class="font-medium text-gray-900">${username}</div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
                <div class="font-medium text-gray-900">${last_name ? last_name + "," : ""} ${first_name ?? ""} ${middle_name ? middle_name[0].toUpperCase() + "." : ""}</div> </td>
            <td class="px-6 py-4 whitespace-nowrap text-gray-500">
                ${email ?? ""}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-gray-500">
                ${phone_no ?? ""}
            </td>
            <!-- ICONS -->
            <td class="px-6 py-4 whitespace-nowrap text-right">
                <div class="flex justify-end gap-2">
                    <button
                        data-user_id="${id}"
                        class="edit-access-btn text-gray-600 hover:text-gray-700 hover:bg-gray-50 p-2 rounded-md transition-colors cursor-pointer"> <i data-lucide="edit" class="h-4 w-4"></i>
                    </button>
                </div>
            </td>
         </tr>
         `;
    }
    
    document.querySelector("#usersContainer").innerHTML = usersHTML;
    for (let btn of document.querySelectorAll(".edit-access-btn"))
      btn.addEventListener("click", function() { openEditAccessModal(this.dataset.user_id) });
  }

  function displayUsers(users) {
    listUsers(users);
    lucide.createIcons();

    const totalUsers = Object.keys(users).length;
    document.querySelector(".total-user-showing").textContent = totalUsers;
    document.querySelector(".total-user").textContent = totalUsers;
  }

  function clearDraft() {
    const users = getCached(Endpoint.listUsers);
    delete users[`${document.querySelector("#edit-access-modal").dataset.user_id}_draft`];
    updateCached(Endpoint.listUsers, users);
  }

  
  async function init() {
    const users = await cacheOrFetchJSON(Endpoint.listUsers);
    await cacheOrFetchJSON(Endpoint.listRoles);
    displayUsers(users); 
    document.querySelector("#search-user").addEventListener("input", function() {
      const value = this.value;
      const filteredUser = Object.fromEntries(Object.values(users)
        .filter(({username,employee: {first_name,middle_name,last_name}}) => !value || (isPatternExists(username,value) || isPatternExists(first_name,value) || isPatternExists(middle_name,value) || isPatternExists(last_name,value)))
        .map((user => ([user.id,user]))));
      displayUsers(filteredUser);
    });

    //modals
    const editAccessModal = document.querySelector("#edit-access-modal");
    const addRoleModal = document.querySelector("#add-role-modal");
    const editPermissionsModal = document.querySelector("#edit-permissions-modal");
    [editAccessModal,addRoleModal,editPermissionsModal].forEach(el => el.addEventListener("click", function(e) {
      if (e.target != this) 
        return;
      closeModal(this);
      if (e.target === editAccessModal)
        clearDraft();
    }));
    [editAccessModal.querySelector(".cancelBtn"),editAccessModal.querySelector(".closeModalBtn")]
      .forEach(e => e.addEventListener("click", () => {
        clearDraft() 
        closeModal(editAccessModal);
     }));
    document.querySelector(".openAddRoleModal").addEventListener("click", () => {
      const userRoles = Object.keys(getCached(Endpoint.listUsers)[`${editAccessModal.dataset.user_id}_draft`].roles ?? {});
      displayAvailableRoles((Object.keys(getCached(Endpoint.listRoles)))?.filter(r => !userRoles.includes(r)));
      openModal(addRoleModal);
    });
    [addRoleModal.querySelector(".closeModalBtn")]
      .forEach(e => e.addEventListener("click", () => closeModal(addRoleModal)));
    [editPermissionsModal.querySelector(".cancelBtn"),editPermissionsModal.querySelector(".closeModalBtn")]
      .forEach(e => e.addEventListener("click", () => closeModal(editPermissionsModal)));

    document.querySelector("#available-roles").addEventListener("change", async function() {
      if (!this.value.trim())
        return;
      const users = getCached(Endpoint.listUsers);
      const userId = editAccessModal.dataset.user_id;
      const user = users[`${userId}_draft`];
      const updatedRole = Object.assign(user.roles ?? {}, {[this.value]: []});
      try {
        user.roles = updatedRole;
        updateCached(Endpoint.listUsers, users);
        closeModal(addRoleModal);
        displayUserRoles(updatedRole);
      } catch (e) {
        alert("ERROR");
        console.log(e);
      }
    });

    editPermissionsModal.querySelector(".saveBtn").addEventListener("click", function() {
      const dataGathered = gatherFormData(document.querySelector("#edit-permissions"));
      const updatedPermission = dataGathered.permission;
      if (!updatedPermission.permissions || !Object.keys(updatedPermission.permissions.length))
        return;    
      const role = editPermissionsModal.dataset.role;
      const permissions = getCached(Endpoint.listRoles)[role];
      const users = getCached(Endpoint.listUsers);
      const userId = editAccessModal.dataset.user_id;
      const user = users[`${userId}_draft`];
      const newPermissions = permissions.map(perm => user.roles[role].includes(perm) ? perm : null)
        .map((perm,i) => updatedPermission.permissions[i] == null ? perm :(updatedPermission.permissions[i] && permissions[i]))
        .filter(Boolean);
      user.roles[role] = newPermissions;
      updateCached(Endpoint.listUsers, users);
      displayUserRoles(user.roles);
      closeModal(editPermissionsModal);
    });

    editAccessModal.querySelector(".saveBtn").addEventListener("click", async function() {
      const users = getCached(Endpoint.listUsers);
      const userId = editAccessModal.dataset.user_id;
      const userDraft = users[`${userId}_draft`]; 
      try {
        await updateUserRoles(userId, userDraft.roles);
        users[userId].roles = JSON.parse(JSON.stringify(userDraft.roles));
        updateCached(Endpoint.listUsers, users);
        await Swal.fire({
          icon: "success",
          title: "Access Updated!",
          text: "Update for user access is written...",
        });
        closeModal(editAccessModal);
        await createNotification({
          type: "user-access-update",
          message: `User Access Updated!`,
          data: {user_id: userId, roles: users[userId].roles}
        });
      } catch(e) {
        await Swal.fire({
          icon: "error",
          title: "Access Updated Failed!",
          text: "Something went wrong...",
        }); 
      }
    });
  }

  await init();
});
