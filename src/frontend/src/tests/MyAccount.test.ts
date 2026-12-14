import { beforeEach, afterEach, describe, test, expect, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { i18n } from '@/i18n/i18n';
import { createPinia } from 'pinia';
import { useUserStore } from '@/stores/userStore';
import { apiExpress } from '@/utils/APIExpress';
import { endpoints } from '@/utils/endpoints';
import MyAccount from '@/views/MyAccount.vue';

const pinia = createPinia();
const store = useUserStore(pinia);

const sendNotification = vi.fn();

afterEach(() => {
	vi.restoreAllMocks();
});

beforeEach(() => {
	store.profile.user = {
		username: 'fake user',
		is_authenticated: true,
		is_staff: false
	};
	store.profile.avatar = 'fake-image';
});

function mountMyAccount() {
	return mount(MyAccount, {
		attachTo: document.body,
		global: {
			plugins: [pinia, i18n],
			renderStubDefaultSlot: true,
			stubs: {
				RouterLink: true,
				RouterView: true,
				Notification: {
					template: '<div data-test="Notification-stub" />',
					methods: {
						sendNotification: vi.fn()
					}
				},
				spinnerLoading: {
					name: 'SpinnerLoading',
					template: '<div data-test="spinner-stub" />',
					methods: {
						finishLoading: vi.fn(),
						startLoading: vi.fn()
					}
				},
				ActionNotification: {
					name: 'ActionNotification',
					template: '<div data-test="ActionNotification-stub" />',
					methods: {
						sendNotification
					}
				}
			},
			mocks: {
				$route: {},
				$router: { push: vi.fn(), replace: vi.fn() }
			}
		}
	});
}

describe('MyAccount tests', () => {
	test('all works', async () => {
		// mount AddSeries component
		const wrapper = mountMyAccount();

		// wait async requests
		await flushPromises();

		const pfp = wrapper.find('img');
		const username = wrapper.find<HTMLInputElement>('[aria-describedby="username-addon"]');

		expect(pfp.attributes('src')).contain('fake-image');
		expect(username.element.value).toBe('fake user');

		wrapper.unmount();
	});
	test('enters a blank username', async () => {
		// mount AddSeries component
		const wrapper = mountMyAccount();

		// wait async requests
		await flushPromises();

		wrapper.find<HTMLInputElement>('[aria-describedby="username-addon"]').setValue('');

		const button = wrapper.find('.card-title > div > div > span');
		button.trigger('click');

		// wait async requests
		await wrapper.vm.$nextTick();
		await flushPromises();

		expect(wrapper.findAll('.is-invalid').length).toBe(1);
		wrapper.unmount();
	});
	test('changes username', async () => {
		// mocks
		const spy = vi.spyOn(apiExpress, 'put');

		spy.mockImplementation(async (url) => {
			if (url.startsWith(endpoints.userMe)) {
				return;
			}
			throw new Error('this url is not allowed');
		});

		// mount AddSeries component
		const wrapper = mountMyAccount();

		// wait async requests
		await flushPromises();

		wrapper.find<HTMLInputElement>('[aria-describedby="username-addon"]').setValue('new username');

		const button = wrapper.find('.card-title > div > div > span');
		button.trigger('click');

		// wait async requests
		await wrapper.vm.$nextTick();
		await flushPromises();

		expect(wrapper.findAll('.is-invalid').length).toBe(0);
		const username = wrapper.find<HTMLInputElement>('[aria-describedby="username-addon"]');
		expect(username.element.value).toBe('new username');

		wrapper.unmount();
	});
	test('changes pfp', async () => {
		// mocks
		const spy = vi.spyOn(apiExpress, 'putImage');

		spy.mockImplementation(async (url) => {
			if (url.startsWith(endpoints.myAvatar)) {
				return;
			}
			throw new Error('this url is not allowed');
		});

		// mount AddSeries component
		const wrapper = mountMyAccount();

		wrapper.vm.$data.imageUploaded = true;

		// wait async requests
		await flushPromises();

		const button = wrapper.find('.input-group > p');
		button.trigger('click');

		// wait async requests
		await wrapper.vm.$nextTick();
		await flushPromises();

		expect(wrapper.findAll('.is-invalid').length).toBe(0);

		wrapper.unmount();
	});
	test('removes pfp', async () => {
		// mocks
		const spy = vi.spyOn(apiExpress, 'putImage');

		spy.mockImplementation(async (url) => {
			if (url.startsWith(endpoints.myAvatar)) {
				return;
			}
			throw new Error('this url is not allowed');
		});

		// mount AddSeries component
		const wrapper = mountMyAccount();

		wrapper.vm.$data.imageUploaded = true;
		store.profile.avatar = '';

		// wait async requests
		await flushPromises();

		const button = wrapper.find('.input-group > p');

		button.trigger('click');

		// wait async requests
		await wrapper.vm.$nextTick();
		await flushPromises();

		const pfp = wrapper.findAll('i');

		expect(wrapper.findAll('.is-invalid').length).toBe(0);
		expect(pfp.length).toBe(1);

		wrapper.unmount();
	});
	test('disables account', async () => {
		// mount AddSeries component
		const wrapper = mountMyAccount();

		// wait async requests
		await flushPromises();

		const button = wrapper.find('.btn-danger');
		button.trigger('click');

		// wait async requests
		await wrapper.vm.$nextTick();
		await flushPromises();

		expect(sendNotification).toHaveBeenCalled();

		wrapper.unmount();
	});
});
