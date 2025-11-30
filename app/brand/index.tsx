import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl, FlatList } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { CategoryPill } from '@/components/CategoryPill';
import { ProductCard } from '@/components/ProductCard';
import { getBrands, getProducts, getProductsByBrand, Brand, Product } from '@/lib/api';

export default function BrandsListScreen() {
	const { token } = useAuth();
	const [brands, setBrands] = useState<Brand[] | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [refreshing, setRefreshing] = useState(false);
	const [selectedBrand, setSelectedBrand] = useState<string>('All');
	const [products, setProducts] = useState<Product[] | null>(null);
	const [productsLoading, setProductsLoading] = useState(false);
	const [productsError, setProductsError] = useState<string | null>(null);

	async function loadProductsForSelection(brandName: string, availableBrands: Brand[] | null) {
		setProductsLoading(true);
		setProductsError(null);
		try {
			if (brandName === 'All') {
				const res = await getProducts(1);
				if (!res.error && Array.isArray(res.data)) {
					setProducts(res.data);
				} else {
					setProducts([]);
					if (res.message) setProductsError(res.message);
				}
				return;
			}

			if (!availableBrands || availableBrands.length === 0) {
				setProducts([]);
				return;
			}

			const brand = availableBrands.find((b) => b.name === brandName);
			if (!brand) {
				setProducts([]);
				return;
			}

			const res = await getProductsByBrand(brand.id, 1, token || undefined);
			if (!res.error && Array.isArray(res.data)) {
				setProducts(res.data);
			} else {
				setProducts([]);
				if (res.message) setProductsError(res.message);
			}
		} finally {
			setProductsLoading(false);
		}
	}

	useEffect(() => {
		let isMounted = true;

		const load = async () => {
			try {
				const res = await getBrands(1, false);
				if (!isMounted) return;
				if (!res.error && Array.isArray(res.data)) {
					setBrands(res.data);
					await loadProductsForSelection('All', res.data);
				} else {
					setBrands([]);
					if (res.message) setError(res.message);
				}
			} catch {
				if (isMounted) {
					setBrands([]);
					setError('Failed to load brands');
				}
			} finally {
				if (isMounted) setLoading(false);
			}
		};

		load();
		return () => {
			isMounted = false;
		};
	}, []);

	const handleRefresh = async () => {
		if (refreshing) return;
		setRefreshing(true);
		setError(null);
		try {
			const res = await getBrands(1, false);
			if (!res.error && Array.isArray(res.data)) {
				setBrands(res.data);
				await loadProductsForSelection(selectedBrand, res.data);
			} else {
				setBrands([]);
				if (res.message) setError(res.message);
			}
		} catch {
			setBrands([]);
			setError('Failed to load brands');
		} finally {
			setRefreshing(false);
		}
	};

	return (
		<ScrollView
			style={styles.container}
			contentContainerStyle={styles.content}
			refreshControl={
				<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#ff1f3d" />
			}
		>
			<Text style={styles.title}>All brands</Text>

			{(loading || refreshing) && !brands && (
				<View style={styles.loadingRow}>
					<ActivityIndicator color="#ff1f3d" />
				</View>
			)}

			{!loading && error && (
				<Text style={styles.errorText}>{error}</Text>
			)}

			{!loading && !error && brands && brands.length === 0 && (
				<Text style={styles.emptyText}>No brands found.</Text>
			)}

			{!loading && !error && brands && brands.length > 0 && (
				<>
					<View style={styles.filtersRow}>
						<ScrollView horizontal showsHorizontalScrollIndicator={false}>
							<CategoryPill
								label="All"
								selected={selectedBrand === 'All'}
								onPress={() => {
									setSelectedBrand('All');
									void loadProductsForSelection('All', brands);
								}}
							/>
							{brands.map((brand) => (
								<CategoryPill
									key={brand.id}
									label={brand.name}
									selected={selectedBrand === brand.name}
									onPress={() => {
										setSelectedBrand(brand.name);
										void loadProductsForSelection(brand.name, brands);
									}}
								/>
							))}
						</ScrollView>
					</View>

					{productsLoading && (!products || products.length === 0) && (
						<View style={styles.loadingRow}>
							<ActivityIndicator color="#ff1f3d" />
						</View>
					)}

					{!productsLoading && productsError && (
						<Text style={styles.errorText}>{productsError}</Text>
					)}

					{!productsLoading && products && products.length === 0 && (
						<Text style={styles.emptyText}>No products found for this brand.</Text>
					)}

					{!productsLoading && products && products.length > 0 && (
						<FlatList
							data={products}
							keyExtractor={(item) => String(item.id)}
							numColumns={2}
							columnWrapperStyle={styles.productRow}
							scrollEnabled={false}
							contentContainerStyle={{ marginTop: 12 }}
							renderItem={({ item }) => (
								<ProductCard
									slug={item.slug}
									title={item.name}
									price={item.price_formatted}
									image={item.image_url}
								/>
							)}
						/>
					)}
				</>
			)}
		</ScrollView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#050505',
	},
	content: {
		paddingHorizontal: 16,
		paddingVertical: 16,
	},
	title: {
		color: '#ffffff',
		fontSize: 20,
		fontWeight: '700',
		marginBottom: 12,
	},
	loadingRow: {
		marginTop: 16,
		alignItems: 'center',
	},
	errorText: {
		marginTop: 8,
		color: '#ff6b81',
		fontSize: 14,
	},
	emptyText: {
		marginTop: 8,
		color: '#aaaaaa',
		fontSize: 14,
	},
	grid: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		marginTop: 8,
		justifyContent: 'space-between',
	},
	brandCard: {
		width: '48%',
		height: 80,
		borderRadius: 12,
		backgroundColor: '#0b0b0b',
		borderWidth: 1,
		borderColor: '#1a1a1a',
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 12,
	},
	brandLogo: {
		width: '80%',
		height: 40,
	},
	brandPlaceholder: {
		paddingHorizontal: 6,
	},
	brandPlaceholderText: {
		color: '#ffffff',
		fontSize: 12,
		textAlign: 'center',
	},
	filtersRow: {
		marginTop: 12,
		marginBottom: 4,
	},
	productRow: {
		justifyContent: 'space-between',
		marginBottom: 12,
	},
});
