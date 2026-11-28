import { afterEach, describe, test, expect, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { i18n } from '@/i18n/i18n';
import { apiExpress } from '@/utils/APIExpress';
import { endpoints } from '@/utils/endpoints';
import { createPublisherFixture, createSeriesFixture, createTypeFixture } from './fixtures/data';
import AddSeries from '@/views/AddSeries.vue';

afterEach(() => {
	vi.restoreAllMocks();
});

function mountAddSeries() {
	return mount(AddSeries, {
		attachTo: document.body,
		global: {
			plugins: [i18n],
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
				SeriesImagePreview: {
					name: 'SeriesImagePreview',
					template: '<img data-test="SeriesImagePreview-stub" src="fake-url" />'
				},
				AdminErrors: {
					name: 'AdminErrors',
					template: '<div data-test="AdminErrors-stub">AdminErrors component</div>'
				}
			},
			mocks: {
				$route: {},
				$router: { push: vi.fn(), replace: vi.fn() }
			}
		}
	});
}

describe('Add series tests', () => {
	test('tests when all is not valid', async () => {
		// mount AddSeries component
		const wrapper = mountAddSeries();

		// wait async requests
		await flushPromises();

		// fill fields
		wrapper.find('#inputNVol').setValue(0);
		wrapper.find('#inputBought').setValue(1);
		wrapper.find('#inputRead').setValue(2);

		const button = wrapper.find('button');
		button.trigger('click');

		// wait async requests
		await wrapper.vm.$nextTick();
		await flushPromises();

		expect(wrapper.findAll('.is-invalid').length).toBe(5);

		wrapper.unmount();
	});
	test('tests if the title is not valid', async () => {
		// mount AddSeries component
		const wrapper = mountAddSeries();

		// wait async requests
		await flushPromises();

		//fill fields
		wrapper.vm.$data.imageUploaded = true;

		const button = wrapper.find('button');
		button.trigger('click');

		// wait async requests
		await wrapper.vm.$nextTick();
		await flushPromises();

		expect(wrapper.findAll('.is-invalid').length).toBe(1);

		wrapper.unmount();
	});
	test('tests if the image is not valid', async () => {
		// mount AddSeries component
		const wrapper = mountAddSeries();

		// wait async requests
		await wrapper.vm.$nextTick();
		await flushPromises();

		// fill fields
		wrapper.find('#floatingInputGrid').setValue('test title');

		const button = wrapper.find('button');
		await button.trigger('click');

		// wait async requests
		await wrapper.vm.$nextTick();
		await flushPromises();

		expect(wrapper.findAll('.is-invalid').length).toBe(1);
		wrapper.unmount();
	});
	test('tests if all work', async () => {
		// mocks
		const spyPost = vi.spyOn(apiExpress, 'post');
		const spyPut = vi.spyOn(apiExpress, 'putImage');

		spyPost.mockImplementation(async (url: string) => {
			if (url.startsWith(endpoints.series)) {
				return createSeriesFixture();
			}
			throw new Error('this url is not allowed');
		});
		spyPut.mockImplementation(async (url: string) => {
			if (url.startsWith(endpoints.imgSeries)) {
				return null;
			}
			throw new Error('this url is not allowed');
		});
		vi.useFakeTimers();

		const wrapper = mountAddSeries();
		// flushPromises() is needed because created() contains two separate awaited
		// async calls getTypes() and getPublishers(), that need to
		// be drained before assertions
		//
		// advanceTimersByTimeAsync() is needed because useFakeTimers can leave
		// scheduled timer callbacks pending and advancing the clock lets
		// those callbacks run and prevents the component state from being stale
		await vi.advanceTimersByTimeAsync(0);
		await flushPromises();
		await vi.advanceTimersByTimeAsync(1);
		await flushPromises();

		await wrapper.find('#floatingInputGrid').setValue('test title');
		wrapper.vm.$data.imageUploaded = true;

		const button = wrapper.find('button');
		await button.trigger('click');

		await wrapper.vm.$nextTick();
		await flushPromises();

		expect(spyPut).toHaveBeenCalledTimes(1);
		expect(spyPost).toHaveBeenCalledTimes(1);

		vi.advanceTimersByTime(1000);
		expect(wrapper.vm.$router.push).toHaveBeenCalledTimes(1);

		wrapper.unmount();
	});
	test('tests n volumes are 0', async () => {
		// mount AddSeries component
		const wrapper = mountAddSeries();

		// wait async requests
		await flushPromises();
		await flushPromises();

		//fill fields
		wrapper.find('#floatingInputGrid').setValue('test title');
		wrapper.vm.$data.imageUploaded = true;
		wrapper.find('#inputNVol').setValue(0);
		wrapper.find('#inputBought').setValue(0);
		wrapper.find('#inputRead').setValue(0);

		const button = wrapper.find('button');
		button.trigger('click');

		// wait async requests
		await wrapper.vm.$nextTick();
		await flushPromises();

		expect(wrapper.findAll('.is-invalid').length).toBe(1);

		wrapper.unmount();
	});
	test('tests vol bought more than n volumes', async () => {
		// mount AddSeries component
		const wrapper = mountAddSeries();

		// wait async requests
		await flushPromises();
		await flushPromises();

		//fill fields
		wrapper.find('#floatingInputGrid').setValue('test title');
		wrapper.vm.$data.imageUploaded = true;
		wrapper.find('#inputBought').setValue(2);

		const button = wrapper.find('button');
		button.trigger('click');

		// wait async requests
		await wrapper.vm.$nextTick();
		await flushPromises();

		expect(wrapper.findAll('.is-invalid').length).toBe(1);

		wrapper.unmount();
	});
	test('tests vol read more than vol bought', async () => {
		// mount AddSeries component
		const wrapper = mountAddSeries();

		// wait async requests
		await flushPromises();
		await flushPromises();

		//fill fields
		wrapper.find('#floatingInputGrid').setValue('test title');
		wrapper.vm.$data.imageUploaded = true;
		wrapper.find('#inputRead').setValue(1);

		const button = wrapper.find('button');
		button.trigger('click');

		// wait async requests
		await wrapper.vm.$nextTick();
		await flushPromises();

		expect(wrapper.findAll('.is-invalid').length).toBe(1);

		wrapper.unmount();
	});
	test('tests when publishers are 0', async () => {
		// mocks
		const spy = vi.spyOn(apiExpress, 'get');

		spy.mockImplementation(async (url: string) => {
			if (url.startsWith(endpoints.types)) {
				return createTypeFixture();
			}
			if (url.startsWith(endpoints.publishers)) {
				return [];
			}
			throw new Error('this url is not allowed');
		});

		// mount AddSeries component
		const wrapper = mountAddSeries();

		// wait async requests
		await flushPromises();
		await flushPromises();

		expect(wrapper.find('[data-test="AdminErrors-stub"]').text()).contain('AdminErrors component');

		wrapper.unmount();
	});
	test('tests when types are 0', async () => {
		// mocks
		const spy = vi.spyOn(apiExpress, 'get');

		spy.mockImplementation(async (url: string) => {
			if (url.startsWith(endpoints.types)) {
				return [];
			}
			if (url.startsWith(endpoints.publishers)) {
				return createPublisherFixture();
			}
			throw new Error('this url is not allowed');
		});

		// mount AddSeries component
		const wrapper = mountAddSeries();

		// wait async requests
		await flushPromises();
		await flushPromises();

		expect(wrapper.find('[data-test="AdminErrors-stub"]').text()).contain('AdminErrors component');

		wrapper.unmount();
	});
});
